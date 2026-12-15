import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { IStorageConfig, ITaskDocument } from '@mirapay/shared-models';

@Injectable({
  providedIn: 'root',
})
export class TaskDocumentsGateway {
  private http = inject(HttpClient);

  getStorageConfig(): Observable<IStorageConfig> {
    return this.http.get<IStorageConfig>('/api/settings/storage');
  }

  updateStorageConfig(storagePath: string): Observable<IStorageConfig> {
    return this.http.put<IStorageConfig>('/api/settings/storage', { storagePath });
  }

  getAll(filters: { projetId?: string; tacheId?: string; date?: string } = {}): Observable<ITaskDocument[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<ITaskDocument[]>('/api/documents', { params });
  }

  getByTask(taskId: string): Observable<ITaskDocument[]> {
    return this.http.get<ITaskDocument[]>(`/api/tasks/${taskId}/documents`);
  }

  upload(taskId: string, file: File, dateDocument: string, userId: string): Observable<ITaskDocument> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('dateDocument', dateDocument);
    formData.append('userId', userId);
    return this.http.post<ITaskDocument>(`/api/tasks/${taskId}/documents`, formData);
  }

  getDownloadUrl(documentId: string): string {
    return `/api/documents/${documentId}/download`;
  }

  delete(documentId: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`/api/documents/${documentId}`);
  }
}
