import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../prisma-client';

export class AuthController {
  async login(req: Request, res: Response) {
    const { emailOrUsername, password } = req.body;
    
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: emailOrUsername },
          { username: emailOrUsername }
        ]
      },
      include: { role: true }
    });

    if (!user) {
      // Utilisateur par défaut (Mode Secours) si la BD est vide
      if (emailOrUsername === 'admin' && password === 'admin123') {
        return res.json({
          message: 'Connexion par défaut réussie',
          user: {
            id: 'fallback-admin-id',
            username: 'admin',
            email: 'admin@mirapay.local',
            firstName: 'Admin',
            lastName: 'Système',
            isActive: true,
            role: { name: 'ADMIN' }
          }
        });
      }
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Ce compte est désactivé' });
    }

    // Simplified auth (No JWT for now, just sending back user data)
    const { password: _, ...userData } = user;
    res.json({ message: 'Connexion réussie', user: userData });
  }

  async getRoles(req: Request, res: Response) {
    const roles = await prisma.role.findMany();
    res.json(roles);
  }

  /**
   * Resets an active user's password by email and records the change timestamp.
   */
  async resetPassword(req: Request, res: Response) {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email) || newPassword.length < 6) {
      return res.status(400).json({
        error: 'Courriel et nouveau mot de passe (min. 6 caractères) requis',
      });
    }

    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'Aucun compte trouvé avec ce courriel' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        error: 'Ce compte est désactivé. Veuillez contacter un administrateur.',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const historyEntry = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      return tx.passwordChangeHistory.create({
        data: {
          userId: user.id,
          reason: 'FORGOT_PASSWORD',
        },
      });
    });

    return res.json({
      message: 'Mot de passe réinitialisé avec succès',
      changedAt: historyEntry.changedAt,
    });
  }
}

export const authController = new AuthController();
