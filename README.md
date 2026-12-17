# Minuit doré

Site de cartes animées et générateur de PDF pour cinq occasions. Les images, la musique et les polices sont incluses dans le dépôt.

## Publier depuis GitHub sur Vercel

1. Dans Vercel, choisir **Add New → Project** et importer le dépôt GitHub. Autoriser l’accès au dépôt si nécessaire.
2. Garder la racine du dépôt et le préréglage **Other**. Le fichier `vercel.json` indique la commande de compilation `npm run build` et le dossier de sortie `dist`. Aucune variable ni base de données n’est requise pour le premier déploiement.
3. Choisir **Deploy**. Ouvrir le domaine de production en `.vercel.app` affiché par Vercel. La démonstration est disponible à la racine et le générateur à `/admin`.
4. Générer un premier PDF sur le domaine de production. Vérifier que le QR code ouvre la carte dans une fenêtre privée, sans connexion. Les liens reprennent le domaine où le PDF est généré. Éviter les URL temporaires de prévisualisation pour les cartes destinées à être imprimées.

## Créer une carte

1. Ouvrir `/admin`. Choisir Anniversaire, Diplôme, Naissance, Mariage ou Nouvel An. Indiquer le nom ou les prénoms, puis personnaliser le message, le mot de fin et la signature. Seul le Nouvel An demande une année. Les textes de naissance s’adressent aux parents et ceux de mariage aux deux mariés. Chaque brouillon reste dans l’onglet jusqu’à son actualisation ou sa fermeture.
2. Tester l’ouverture avec « Voir l’animation ». L’aperçu utilise le brouillon dans le navigateur et ne crée aucun lien. Chaque occasion a son papier et son cachet. Choisir ensuite « Générer le PDF ». Chaque génération crée une adresse distincte, même si le texte est identique. « Télécharger à nouveau » reprend le même PDF. Garder le fichier pour retrouver le lien.
3. Vérifier « Voir la lettre ». Imprimer à 100 % (85 × 55 mm) puis tester le QR code de l’épreuve. Pour un envoi numérique, partager le document PDF ou copier le lien complet.
4. Toucher l’enveloppe, puis le bouton de fin de lettre pour lancer l’animation de l’occasion. « Revoir l’ouverture » rejoue la scène. Le bouton musique permet d’interrompre ou de reprendre le piano.

## Liens et confidentialité

Le navigateur crée un identifiant et une clé AES-GCM par lettre. Le PDF cliquable et son QR code contiennent la même adresse. Toute personne qui possède le lien complet peut lire la lettre sans connexion. Le nom imprimé sur la carte est visible. Le formulaire est public et aucun annuaire de lettres n’est proposé.

Par défaut, la lettre chiffrée et sa clé se trouvent après le `#` de l’adresse. Cette partie reste dans le navigateur lors de la requête HTTP. Il faut conserver et partager le lien en entier. Ce mode ne nécessite aucun stockage côté serveur et ne permet pas de révoquer une lettre individuelle. Le champ du message ne fixe aucun nombre maximal de mots ou de caractères. Le générateur affiche simplement le nombre de mots.

La taille du lien dépend du texte après compression. Quand il dépasse la capacité d’un QR code, le générateur produit une carte numérique cliquable avec une enveloppe et signale l’absence de QR code. Envoyer le fichier PDF ou copier le lien complet. Certains lecteurs de PDF et services de messagerie limitent la longueur des liens. Pour imprimer de longues lettres avec un QR code, activer les liens courts ci-dessous avant de générer la carte.

### Option pour des liens plus courts

Dans le projet Vercel, ouvrir **Storage**, créer un stockage **Blob** avec accès **Private** et le connecter au projet pour la production. Conserver les noms de variables par défaut. Relancer le déploiement pour que la compilation active automatiquement le mode liens courts. La fonction `api/lettres.js` utilise le SDK Vercel côté serveur. Ne jamais coller de jeton dans le dépôt ou dans les scripts publics.

Ce mode enregistre uniquement les données chiffrées dans le stockage privé. Le lien `/lettre/identifiant#clé` reste lisible tant que le domaine, la fonction et le stockage sont disponibles. Les liens autonomes créés avant cette activation restent valables. Surveiller les quotas de stockage et de requêtes si le formulaire public est diffusé largement.

Les PDF déjà distribués depuis un autre domaine restent liés à cet hébergement. Conserver cet hébergement pour les anciennes cartes ou générer de nouveaux PDF depuis le domaine Vercel.

## Développement

Avec Node.js 24, exécuter `npm ci`, puis `npm test`. Les tests couvrent les deux modes de liens, les thèmes, les fichiers compilés et la trajectoire de la lettre. Ils utilisent un stockage simulé. La commande `npm run build` prépare les pages et ressources dans `dist/`. Les licences se trouvent dans `licenses/`.

Les éléments de papeterie sont fournis dans `public/assets/poste/`. Pour les redessiner, exécuter `node scripts/stationery.cjs` depuis la racine avec `@napi-rs/canvas` 1.2.1 installé. Cette étape est facultative.
