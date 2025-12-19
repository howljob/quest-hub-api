const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Configure Google OAuth 2.0 Strategy
 */
passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback'
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails[0].value;
                const name = profile.displayName || profile.name?.givenName || 'User';
                const photo = profile.photos[0]?.value || null;

                // Ищем пользователя по email
                let user = await prisma.user.findUnique({
                    where: { email }
                });

                // Если пользователя нет - создаем его с ролью PLAYER
                if (!user) {
                    user = await prisma.user.create({
                        data: {
                            email,
                            name,
                            photo,
                            role: 'PLAYER',
                            // Пароль не храним для OAuth-пользователей
                            password: null
                        }
                    });
                } else {
                    // Обновляем имя и фото, если они изменились
                    user = await prisma.user.update({
                        where: { id: user.id },
                        data: {
                            name,
                            photo
                        }
                    });
                }

                return done(null, user);
            } catch (error) {
                console.error('Error in Google OAuth strategy:', error);
                return done(error, null);
            }
        }
    )
);

/**
 * Serialize user for session
 */
passport.serializeUser((user, done) => {
    done(null, user.id);
});

/**
 * Deserialize user from session
 */
passport.deserializeUser(async (id, done) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id }
        });
        done(null, user);
    } catch (error) {
        console.error('Error deserializing user:', error);
        done(error, null);
    }
});

module.exports = passport;




