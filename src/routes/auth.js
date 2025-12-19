const express = require('express');
const router = express.Router();
const passport = require('passport');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Initiate Google OAuth authentication
 * GET /api/auth/google
 */
router.get(
    '/google',
    passport.authenticate('google', {
        scope: ['profile', 'email']
    })
);

/**
 * Google OAuth callback handler
 * GET /api/auth/google/callback
 */
router.get(
    '/google/callback',
    passport.authenticate('google', {
        failureRedirect: '/login'
    }),
    (req, res) => {
        try {
            // Генерируем JWT токен на основе id пользователя
            const token = jwt.sign(
                { userId: req.user.id, email: req.user.email },
                process.env.JWT_SECRET || 'your-secret-key-change-in-production',
                { expiresIn: '7d' }
            );

            // Редирект на фронтенд с токеном в query параметре
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            res.redirect(`${frontendUrl}/oauth/success?token=${token}`);
        } catch (error) {
            console.error('Error generating JWT token:', error);
            res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/oauth/error`);
        }
    }
);

/**
 * Get current authenticated user
 * GET /api/auth/me
 * Requires: Authorization: Bearer <token>
 */
router.get('/me', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const token = authHeader.substring(7);
        
        // Верифицируем JWT токен
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || 'your-secret-key-change-in-production'
        );

        // Получаем пользователя из базы данных
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                name: true,
                photo: true,
                role: true,
                createdAt: true,
                updatedAt: true
            }
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ user });
    } catch (error) {
        console.error('Error in /api/auth/me:', error);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Invalid token' });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired' });
        }

        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;

