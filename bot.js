// =============================================================
// Discord Keyword Responder Bot
// Version: 1.2.0
//
// Micro-bot qui surveille des channels Discord et répond
// automatiquement quand un mot-clé (ou une regex) est détecté.
//
// Configuration : voir triggers.json
// =============================================================

const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

// --- Chemins de configuration ---
const CONFIG_PATH = path.join(__dirname, 'config', 'config.json');
const TRIGGERS_PATH = path.join(__dirname, 'config', 'triggers.json');

// --- Chargement de la configuration ---
function loadJSON(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`[ERREUR] Impossible de charger ${filePath} :`, err.message);
    process.exit(1);
  }
}

let config = loadJSON(CONFIG_PATH);
let triggers = loadJSON(TRIGGERS_PATH);

// --- Compilation des regex ---
// Chaque trigger peut avoir :
//   - "regex": true   → le champ "pattern" est une regex brute
//   - "regex": false   → le champ "pattern" est un mot, on construit
//                        automatiquement une regex avec word boundaries
function compileTriggers(triggerList) {
  return triggerList.map((trigger) => {
    let regex;
    if (trigger.regex) {
      // L'utilisateur fournit sa propre regex
      regex = new RegExp(trigger.pattern, 'i');
    } else {
      // Mot simple : on échappe les caractères spéciaux regex
      // et on ajoute des word boundaries
      const escaped = trigger.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      regex = new RegExp(`\\b${escaped}\\b`, 'i');
    }
    return {
      name: trigger.name || trigger.pattern,
      regex,
      replies: trigger.replies,
      chance: trigger.chance !== undefined ? trigger.chance : 1,
    };
  });
}

let compiledTriggers = compileTriggers(triggers);
console.log(`[INFO] ${compiledTriggers.length} trigger(s) chargé(s).`);

// --- Cooldowns par trigger ---
// Stocke le timestamp du dernier déclenchement de chaque trigger.
// Clé = trigger.name, valeur = Date.now() du dernier déclenchement.
// Réinitialisé au redémarrage du bot.
const cooldowns = {};

// --- Hot-reload des triggers ---
// Surveille le fichier triggers.json pour recharger automatiquement
// sans redémarrer le container.
if (config.hotReload) {
  fs.watchFile(TRIGGERS_PATH, { interval: 5000 }, () => {
    console.log('[INFO] Modification détectée sur triggers.json, rechargement...');
    try {
      const raw = fs.readFileSync(TRIGGERS_PATH, 'utf-8');
      triggers = JSON.parse(raw);
      compiledTriggers = compileTriggers(triggers);
      console.log(`[INFO] ${compiledTriggers.length} trigger(s) rechargé(s).`);
    } catch (err) {
      console.error('[ERREUR] Rechargement échoué, triggers inchangés :', err.message);
    }
  });
}

// --- Création du client Discord ---
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// --- Event : Bot prêt ---
client.once('ready', () => {
  console.log(`[INFO] Bot connecté en tant que ${client.user.tag}`);
  console.log(`[INFO] Channels surveillés : ${config.allowedChannels.join(', ')}`);
  console.log(`[INFO] Hot-reload : ${config.hotReload ? 'activé' : 'désactivé'}`);
  const cd = config.triggerCooldown || 0;
  console.log(`[INFO] Cooldown par trigger : ${cd > 0 ? cd + ' minute(s)' : 'désactivé'}`);
});

// --- Event : Nouveau message ---
client.on('messageCreate', (message) => {
  // Ignorer les bots (anti-boucle critique)
  if (message.author.bot) return;

  // Filtrer par channel
  if (config.allowedChannels.length > 0 && !config.allowedChannels.includes(message.channel.id)) {
    return;
  }

  const content = message.content;
  if (!content) return;

  // Durée du cooldown en millisecondes (0 = désactivé)
  const cooldownMs = (config.triggerCooldown || 0) * 60 * 1000;

  // Tester chaque trigger
  for (const trigger of compiledTriggers) {
    if (trigger.regex.test(content)) {

      // Vérifier le cooldown du trigger
      if (cooldownMs > 0 && cooldowns[trigger.name]) {
        const elapsed = Date.now() - cooldowns[trigger.name];
        if (elapsed < cooldownMs) {
          // Ce trigger est encore en cooldown, on passe au suivant
          if (config.singleTriggerPerMessage) {
            break;
          }
          continue;
        }
      }

      // Vérifier la probabilité de déclenchement
      // chance = 1 → toujours, chance = 0.2 → 1 fois sur 5, etc.
      if (Math.random() > trigger.chance) {
        // Le mot a matché mais le tirage au sort dit non
        if (config.singleTriggerPerMessage) {
          break;
        }
        continue;
      }

      // Choisir une réponse aléatoire
      const reply = trigger.replies[Math.floor(Math.random() * trigger.replies.length)];

      message.channel.send(reply).catch((err) => {
        console.error(`[ERREUR] Envoi échoué (channel ${message.channel.id}) :`, err.message);
      });

      // Enregistrer le timestamp du déclenchement pour le cooldown
      if (cooldownMs > 0) {
        cooldowns[trigger.name] = Date.now();
      }

      // Un seul trigger par message (configurable)
      if (config.singleTriggerPerMessage) {
        break;
      }
    }
  }
});

// --- Démarrage ---
const token = process.env.DISCORD_TOKEN || config.token;
if (!token) {
  console.error('[ERREUR] Aucun token Discord fourni. Définir DISCORD_TOKEN ou config.token.');
  process.exit(1);
}

client.login(token);
