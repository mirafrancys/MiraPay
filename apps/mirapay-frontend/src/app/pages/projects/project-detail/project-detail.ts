import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProjectsGateway } from '../../../cores/gateways/projects.gateway';
import { TasksGateway } from '../../../cores/gateways/tasks.gateway';
import { ClientsGateway } from '../../../cores/gateways/clients.gateway';
import { TaskDocumentsGateway } from '../../../cores/gateways/task-documents.gateway';
import { TimeEntriesGateway } from '../../../cores/gateways/time-entries.gateway';
import { AuthGateway } from '../../../cores/gateways/auth.gateway';
import { IProject, ITask, IClient, ITaskDocument, ITaskNote, ITimeEntry } from '@mirapay/shared-models';
import { TranslationService } from '../../../cores/services/translation.service';
import { ProjectEditDlgComponent } from '../../../components/projects/project-edit-dlg/project-edit-dlg';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, ProjectEditDlgComponent],
  templateUrl: './project-detail.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './project-detail.scss'
})
export class ProjectDetailComponent implements OnInit {
  route = inject(ActivatedRoute);
  router = inject(Router);
  projectsGateway = inject(ProjectsGateway);
  tasksGateway = inject(TasksGateway);
  clientsGateway = inject(ClientsGateway);
  taskDocumentsGateway = inject(TaskDocumentsGateway);
  timeEntriesGateway = inject(TimeEntriesGateway);
  authGateway = inject(AuthGateway);
  fb = inject(FormBuilder);
  ts = inject(TranslationService);

  project = signal<IProject | null>(null);
  tasks = signal<ITask[]>([]);
  clients = signal<IClient[]>([]);
  isModalOpen = signal<boolean>(false);
  isProjectModalOpen = signal<boolean>(false);
  taskForm!: FormGroup;

  // Storage & Task Work Tracking signals
  storagePath = signal<string>('');
  storageStatusMessage = signal<string>('');
  selectedTask = signal<ITask | null>(null);
  taskDocuments = signal<ITaskDocument[]>([]);
  taskNotes = signal<ITaskNote[]>([]);
  taskTimeEntries = signal<ITimeEntry[]>([]);
  activePunch = signal<ITimeEntry | null>(null);
  workError = signal<string>('');

  selectedFile: File | null = null;
  documentDate = new Date().toISOString().substring(0, 10);
  newNoteContent = '';
  rangeStart = '';
  rangeEnd = '';
  rangeComment = '';

  async ngOnInit() {
    this.authGateway.checkAuth();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadProject(id);
      this.loadTasks(id);
    }
    this.initForm();
    this.loadStorageConfig();
    this.loadActivePunch();
    
    try {
      this.clients.set(await firstValueFrom(this.clientsGateway.getAll()));
    } catch (e) {
      console.error('Erreur chargement clients', e);
    }
  }

  initForm() {
    this.taskForm = this.fb.group({
      titre: ['', Validators.required],
      description: [''],
      type: ['analyse', Validators.required],
      tacheFacturable: [true],
      priorite: ['normale', Validators.required],
      statut: ['new', Validators.required],
      dateDebutPrevue: [''],
      dateEcheance: ['']
    });
  }

  async loadProject(id: string) {
    try {
      const data = await firstValueFrom(this.projectsGateway.getOne(id));
      this.project.set(data);
      this.projectsGateway.activeProject.set(data);
    } catch (error) {
      console.error('Erreur chargement projet', error);
    }
  }

  closeProject() {
    this.projectsGateway.activeProject.set(null);
    this.router.navigate(['/projects']);
  }

  openEditModal() {
    this.isProjectModalOpen.set(true);
  }

  async onSaveProject(payload: Partial<IProject>) {
    try {
      const currentProject = this.project();
      if (currentProject) {
        await firstValueFrom(this.projectsGateway.update(currentProject.id, payload));
        this.loadProject(currentProject.id); // Refresh
      }
      this.isProjectModalOpen.set(false);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du projet', error);
      alert('Erreur: ' + (error as Error).message);
    }
  }

  async loadTasks(projectId: string) {
    try {
      this.tasks.set(await firstValueFrom(this.tasksGateway.getByProject(projectId)));
    } catch (error) {
      console.error('Erreur chargement tâches', error);
    }
  }

  openModal() {
    this.taskForm.reset({
      type: 'analyse',
      tacheFacturable: true,
      priorite: 'normale',
      statut: 'new'
    });
    this.isModalOpen.set(true);
  }

  closeModal() {
    this.isModalOpen.set(false);
  }

  async onSubmit() {
    const currentProject = this.project();
    if (this.taskForm.invalid || !currentProject) return;

    try {
      const payload = {
        ...this.taskForm.value,
        projetId: currentProject.id
      };
      
      // Cleanup dates before sending if empty
      if (!payload.dateDebutPrevue) delete payload.dateDebutPrevue;
      if (!payload.dateEcheance) delete payload.dateEcheance;

      await firstValueFrom(this.tasksGateway.create(payload));
      this.closeModal();
      this.loadTasks(currentProject.id); // Rafraîchir
    } catch (error) {
      console.error('Erreur creation tâche', error);
      alert('Erreur: ' + (error as Error).message);
    }
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'haute': return 'badge-danger';
      case 'normale': return 'badge-warning';
      case 'basse': return 'badge-success';
      default: return 'badge-secondary';
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'terminer': return 'badge-success';
      case 'en_cours': return 'badge-info';
      case 'fermer': return 'badge-secondary';
      default: return 'badge-light';
    }
  }

  private getCurrentUserId(): string {
    return this.authGateway.currentUser()?.id || 'fallback-admin-id';
  }

  async loadStorageConfig() {
    try {
      const cfg = await firstValueFrom(this.taskDocumentsGateway.getStorageConfig());
      this.storagePath.set(cfg.storagePath);
    } catch (e) {
      console.error('Erreur chargement config stockage', e);
    }
  }

  async saveStorageConfig() {
    this.storageStatusMessage.set('');
    this.workError.set('');
    try {
      const cfg = await firstValueFrom(this.taskDocumentsGateway.updateStorageConfig(this.storagePath()));
      this.storagePath.set(cfg.storagePath);
      this.storageStatusMessage.set(this.ts.translate('SETTINGS.STORAGE_SAVED'));
    } catch (e) {
      this.workError.set((e as Error).message || 'Erreur lors de la configuration du stockage');
    }
  }

  async selectTaskForWork(task: ITask) {
    this.selectedTask.set(task);
    this.workError.set('');
    await Promise.all([
      this.loadTaskDocuments(task.id),
      this.loadTaskNotes(task.id),
      this.loadTaskTimeEntries(task.id),
      this.loadActivePunch(),
    ]);
  }

  async loadTaskDocuments(taskId: string) {
    try {
      this.taskDocuments.set(await firstValueFrom(this.taskDocumentsGateway.getByTask(taskId)));
    } catch (e) {
      console.error('Erreur chargement documents', e);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files && input.files.length > 0 ? input.files[0] : null;
  }

  async uploadDocument() {
    const task = this.selectedTask();
    if (!task || !this.selectedFile) return;
    this.workError.set('');
    try {
      await firstValueFrom(
        this.taskDocumentsGateway.upload(task.id, this.selectedFile, this.documentDate, this.getCurrentUserId()),
      );
      this.selectedFile = null;
      await this.loadTaskDocuments(task.id);
    } catch (e) {
      this.workError.set((e as { error?: { error?: string } })?.error?.error || (e as Error).message);
    }
  }

  async deleteDocument(docId: string) {
    const task = this.selectedTask();
    if (!task) return;
    try {
      await firstValueFrom(this.taskDocumentsGateway.delete(docId));
      await this.loadTaskDocuments(task.id);
    } catch (e) {
      this.workError.set((e as Error).message);
    }
  }

  async loadTaskNotes(taskId: string) {
    try {
      this.taskNotes.set(await firstValueFrom(this.tasksGateway.getNotes(taskId)));
    } catch (e) {
      console.error('Erreur chargement notes', e);
    }
  }

  async addTaskNote() {
    const task = this.selectedTask();
    if (!task || !this.newNoteContent.trim()) return;
    this.workError.set('');
    try {
      await firstValueFrom(this.tasksGateway.addNote(task.id, this.getCurrentUserId(), this.newNoteContent.trim()));
      this.newNoteContent = '';
      await this.loadTaskNotes(task.id);
    } catch (e) {
      this.workError.set((e as Error).message);
    }
  }

  async loadTaskTimeEntries(taskId: string) {
    try {
      this.taskTimeEntries.set(await firstValueFrom(this.timeEntriesGateway.getAll({ tacheId: taskId })));
    } catch (e) {
      console.error('Erreur chargement temps tâche', e);
    }
  }

  async loadActivePunch() {
    try {
      const punch = await firstValueFrom(this.timeEntriesGateway.getActivePunch(this.getCurrentUserId()));
      this.activePunch.set(punch);
    } catch (e) {
      console.error('Erreur chargement punch actif', e);
    }
  }

  async startPunch() {
    const task = this.selectedTask();
    if (!task) return;
    this.workError.set('');
    try {
      const punch = await firstValueFrom(this.timeEntriesGateway.punchIn(this.getCurrentUserId(), task.id));
      this.activePunch.set(punch);
      await this.loadTaskTimeEntries(task.id);
    } catch (e) {
      this.workError.set((e as { error?: { error?: string } })?.error?.error || (e as Error).message);
    }
  }

  async stopPunch() {
    const punch = this.activePunch();
    const task = this.selectedTask();
    if (!punch) return;
    this.workError.set('');
    try {
      await firstValueFrom(this.timeEntriesGateway.punchOut(punch.id));
      this.activePunch.set(null);
      if (task) {
        await this.loadTaskTimeEntries(task.id);
      }
    } catch (e) {
      this.workError.set((e as { error?: { error?: string } })?.error?.error || (e as Error).message);
    }
  }

  async addTimeRange() {
    const task = this.selectedTask();
    const project = this.project();
    if (!task || !project || !this.rangeStart || !this.rangeEnd) return;
    this.workError.set('');
    try {
      await firstValueFrom(
        this.timeEntriesGateway.create({
          userId: this.getCurrentUserId(),
          projetId: project.id,
          tacheId: task.id,
          date: this.rangeStart.substring(0, 10),
          heureDebut: new Date(this.rangeStart).toISOString(),
          heureFin: new Date(this.rangeEnd).toISOString(),
          dureeHeures: 0,
          estFacturable: task.tacheFacturable,
          commentaire: this.rangeComment || undefined,
        }),
      );
      this.rangeStart = '';
      this.rangeEnd = '';
      this.rangeComment = '';
      await this.loadTaskTimeEntries(task.id);
    } catch (e) {
      this.workError.set((e as { error?: { error?: string } })?.error?.error || (e as Error).message);
    }
  }
}
