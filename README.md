# CloudOps Manager

> Projet réalisé dans le cadre du cours NestJS.

CloudOps Manager est une plateforme de gestion de projets, serveurs et applications cloud. Elle offre une supervision des métriques système (CPU, RAM) et un système d'alertes configurable. L'accès est sécurisé par authentification JWT avec trois niveaux de rôles (Admin, DevOps, Viewer).

---

## Technologies utilisées

| Côté | Stack |
|---|---|
| Backend | NestJS, TypeScript, Prisma ORM |
| Base de données | PostgreSQL (via Docker) |
| Sécurité | JWT, Passport, bcrypt |
| Infrastructure | Docker, Docker Compose |
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts |
| Tests (à venir) | Jest |
| Documentation API (à venir) | Swagger / OpenAPI |

---

## Prérequis

- **Node.js** LTS (v20 ou plus) : https://nodejs.org
- **npm** (inclus avec Node.js)
- **Git** : https://git-scm.com
- **Docker Desktop** : https://www.docker.com/products/docker-desktop

---

## Installation et lancement

### 1. Cloner le dépôt

```bash
git clone https://github.com/sifaoui235/Projet-NestJS-CloudOps.git
cd Projet-NestJS-CloudOps
```

### 2. Lancer la base de données PostgreSQL

```bash
docker compose up -d db
```

### 3. Configurer les variables d'environnement

```bash
cd backend
cp .env.example .env
```

Sous Windows (invite de commandes), utilisez `copy .env.example .env`.
Ouvrez ensuite `.env` et vérifiez les valeurs (voir la section « Variables d'environnement »).

### 4. Installer les dépendances

```bash
npm install
```

### 5. Générer le client Prisma et appliquer les migrations

```bash
npx prisma generate
npx prisma migrate deploy
```

### 6. Charger les données de démonstration

```bash
npx prisma db seed
```

### 7. Démarrer le serveur

```bash
npm run start:dev
```

L'API est disponible sur : **http://localhost:4000/api**

### 8. Lancer le frontend Next.js

Dans un second terminal :

```bash
cd frontend
npm install
npm run dev
```

L'interface est disponible sur : **http://localhost:3000**

Le frontend relaie les appels `/api/*` vers le backend (rewrites Next.js), il n'y a donc pas de CORS à configurer.
L'adresse du backend se règle avec la variable `BACKEND_URL` (par défaut `http://localhost:4000`, voir `frontend/.env.example`).

---

## Variables d'environnement

Copiez `backend/.env.example` vers `backend/.env` et renseignez les valeurs suivantes :

| Variable | Description |
|---|---|
| `DATABASE_URL` | URL de connexion PostgreSQL. Avec Docker : `postgresql://cloudops:cloudops@localhost:5433/cloudops?schema=public` |
| `JWT_SECRET` | Clé secrète utilisée pour signer les tokens JWT. Choisissez une chaîne longue et aléatoire. |
| `JWT_EXPIRES_IN` | Durée de validité d'un token JWT (exemple : `7d`). |
| `PORT` | Port d'écoute du serveur NestJS (`4000` dans `.env.example`). |
| `SIMULATION_ENABLED` | `true` (défaut) : le backend génère une mesure CPU/RAM simulée par serveur à intervalle régulier. |
| `SIMULATION_INTERVAL_MS` | Intervalle de la collecte simulée en millisecondes (défaut `30000`). |
| `METRICS_RETENTION_DAYS` | Les mesures plus anciennes sont purgées chaque nuit à 3 h (défaut `30`). |

---

## Comptes de démonstration

Les comptes suivants sont créés automatiquement par le seed (`npx prisma db seed`) :

| Email | Mot de passe | Rôle |
|---|---|---|
| `admin@cloudops.local` | `Password123!` | ADMIN |
| `devops@cloudops.local` | `Password123!` | DEVOPS |
| `viewer@cloudops.local` | `Password123!` | VIEWER |

---

## Documentation de l'API

> Swagger sera disponible à l'adresse **http://localhost:4000/api/docs** une fois le module installé.

### Authentification

1. Appelez `POST /api/auth/login` avec votre email et votre mot de passe :

```json
{
  "email": "admin@cloudops.local",
  "password": "Password123!"
}
```

2. Récupérez le champ `access_token` dans la réponse.

3. Ajoutez le token dans l'en-tête de chaque requête :

```
Authorization: Bearer <access_token>
```

### Endpoints principaux

| Méthode | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Créer un compte (rôle VIEWER par défaut) |
| POST | `/api/auth/login` | Se connecter et obtenir un JWT |
| GET | `/api/auth/me` | Profil de l'utilisateur connecté |
| PATCH | `/api/users/:id/role` | Changer le rôle d'un utilisateur (ADMIN uniquement) |
| GET | `/api/projects` | Liste des projets |
| GET | `/api/servers` | Liste des serveurs |
| GET | `/api/alerts` | Liste des alertes |
| GET | `/api/metrics` | Liste des métriques |

Les modules teams, projects, environments, servers, applications, metrics et alerts exposent aussi les routes POST, PATCH et DELETE.

### Monitoring, alertes et dashboard

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/metrics?serverId=&period=&limit=` | Dernières mesures (période `1h`, `24h`, `7d`, `30d`) |
| GET | `/api/metrics/history?serverId=&period=` | Historique agrégé CPU / RAM / disponibilité par tranche de temps |
| GET | `/api/metrics/availability?serverId=&period=` | Disponibilité calculée par serveur + moyennes et pics |
| POST | `/api/metrics/simulate?serverId=` | Déclenche une collecte simulée immédiate (ADMIN, DEVOPS) |
| GET/POST/PATCH/DELETE | `/api/alert-thresholds` | CRUD des seuils d'alerte (serverId vide = seuil global) |
| GET | `/api/alerts?status=&severity=&serverId=&page=&limit=&search=` | Historique paginé des incidents |
| PATCH | `/api/alerts/:id/acknowledge` | Prise en charge (OPEN → ACKNOWLEDGED, utilisateur connecté enregistré) |
| PATCH | `/api/alerts/:id/resolve` | Résolution (→ RESOLVED, utilisateur connecté enregistré) |
| GET | `/api/dashboard/summary?projectId=&provider=&period=` | Compteurs et agrégations globales |
| GET | `/api/dashboard/usage?projectId=&provider=&period=` | Série temporelle moyenne CPU / RAM |

**Fonctionnement du monitoring :**
1. Une tâche planifiée (`@nestjs/schedule`) crée une mesure par serveur toutes les 30 s : marche aléatoire avec pics occasionnels. Les serveurs `OFFLINE` sont mesurés « injoignables », les serveurs `MAINTENANCE` sont ignorés.
2. Chaque nouvelle mesure (simulée ou envoyée par `POST /api/metrics`) est comparée aux seuils actifs. Le seuil dépassé le plus grave crée une alerte.
3. Pas de doublon : tant qu'une alerte non résolue existe pour le même serveur et la même métrique, aucune nouvelle alerte n'est créée, sauf escalade vers une gravité supérieure (WARNING → CRITICAL).
4. La disponibilité est la part des mesures où le serveur répondait (`isUp`) sur la période.

---

## Frontend

| Page | Contenu |
|---|---|
| `/login`, `/register` | Connexion (boutons de comptes de démo) et inscription |
| `/dashboard` | Compteurs, graphiques CPU/RAM, serveurs/applications/alertes par statut, derniers incidents ; filtres projet, fournisseur, période ; actualisation 30 s |
| `/projects` | CRUD projets avec pagination, recherche et filtre côté serveur |
| `/environments`, `/servers`, `/applications`, `/teams` | CRUD avec recherche, filtres et pagination |
| `/monitoring` | Historique CPU/RAM par serveur, disponibilité calculée, actualisation 15 s, collecte immédiate |
| `/alerts` | Historique des incidents, filtres gravité/statut/serveur, prise en charge et résolution |
| `/thresholds` | CRUD des seuils d'alerte configurables |
| `/users` | Gestion des rôles (ADMIN uniquement) |

Protection des routes : le JWT est stocké dans un cookie lu par `src/middleware.ts`, qui redirige vers `/login` sans session valide et bloque `/users` aux non-admins. Les boutons Ajouter / Modifier / Supprimer sont masqués selon le rôle ; le backend reste la référence (RolesGuard).

---

## Rôles et permissions

| Action | VIEWER | DEVOPS | ADMIN |
|---|---|---|---|
| Lire (GET) | Oui | Oui | Oui |
| Créer (POST) | Non | Oui | Oui |
| Modifier (PATCH) | Non | Oui | Oui |
| Supprimer (DELETE) | Non | Non | Oui |
| Changer les rôles | Non | Non | Oui |

---

## Structure du projet

```
Projet-NestJS-CloudOps/
  compose.yaml            Base de données PostgreSQL (Docker)
  frontend/
    src/app/(auth)/       Pages connexion et inscription
    src/app/(app)/        Pages protégées (dashboard, projets, serveurs...)
    src/components/       Composants UI, tableau CRUD générique, graphiques
    src/lib/              Client API, authentification, types
    src/middleware.ts     Protection des routes par rôle
  backend/
    prisma/
      schema.prisma       Modèles de données
      migrations/         Historique des migrations SQL
      seed.ts             Données de démonstration
    src/
      auth/               Inscription, connexion, JWT
      users/              Gestion des utilisateurs
      teams/              Équipes
      projects/           Projets
      environments/       Environnements (dev, staging, prod)
      servers/            Serveurs cloud
      applications/       Applications déployées
      metrics/            Métriques CPU/RAM, historique, disponibilité, simulation planifiée
      alerts/             Alertes, prise en charge / résolution, détection automatique
      alert-thresholds/   Seuils d'alerte configurables
      dashboard/          Compteurs et agrégations du tableau de bord
      common/             Guards et décorateurs partagés
      prisma/             Module Prisma (service global)
```

---

## Tests

```bash
npm test
```

> Les tests Jest seront ajoutés dans une prochaine étape du projet.

---

## Docker (lancement complet)

> Un `docker-compose` global incluant le backend sera ajouté prochainement.

Pour l'instant, seule la base de données tourne dans Docker :

```bash
docker compose up -d db
```

---

## Déploiement

> Le lien de l'application déployée sera ajouté ici une fois le déploiement effectué.

---

## Équipe

| Membre | Partie réalisée |
|---|---|
| Rami | Analyse, modèle de données Prisma, migrations, seed, squelette des modules |
| Samar | Authentification JWT, rôles (RBAC), routes d'écriture, validation des DTO, README |
| Aziz | À compléter |
| Membre 4 | À compléter |
