/* ============================================================
   COMPTABLE DE POCHE — Logique de l'application
   Mode API  : appels vers api.py (Flask + Anthropic)
   Mode démo : base de connaissances locale (fallback)
   ============================================================ */

const API_URL = "const API_URL = "https://comptable-de-poche.onrender.com/api/question";";

const KB = [
  {
    triggers: ['café', 'cafe', 'caffe', 'espresso', 'americain', 'boisson'],
    response: `<p>En général, <strong>non</strong>. Le café du matin à la maison, c'est une dépense personnelle.</p>
<p>Par contre, si tu reçois un client au café et tu paies pour vous deux :</p>
<p><span class="cat-chip">Repas et représentation → 50% déductible</span></p>
<p>Garde ta facture et note le nom du client + le sujet discuté — ça te protège lors d'une vérification.</p>`,
    sources: [
      'ARC, Guide T4002 — Repas et frais de représentation',
      'Revenu Québec — TP-80, Revenus et dépenses d\'entreprise ou de profession'
    ]
  },
  {
    triggers: ['cellulaire', 'téléphone', 'telephone', 'cell', 'phone', 'iphone', 'android', 'mobile', 'forfait'],
    response: `<p>Oui, mais en proportion de ton usage professionnel.</p>
<p>Si tu utilises ton téléphone 60% pour le travail et 40% personnel, tu déduis <strong>60% du forfait mensuel</strong>.</p>
<p><span class="cat-chip">Frais de bureau / communications → % usage professionnel</span></p>
<p>Pour l'achat du téléphone lui-même, c'est traité comme une immobilisation — différent du forfait mensuel. Demande-moi les détails si tu veux.</p>`,
    sources: [
      'ARC, Guide T4002 — Frais de téléphone et services publics',
      'Revenu Québec — TP-80, Dépenses de bureau'
    ]
  },
  {
    triggers: ['voiture', 'auto', 'automobile', 'véhicule', 'vehicule', 'kilométrage', 'kilometrage', 'km', 'essence', 'carburant', 'stationnement'],
    response: `<p>Oui — en proportion de ton usage professionnel.</p>
<p>Deux méthodes :</p>
<p><strong>1. Méthode kilométrage</strong> — tiens un journal de bord (date, destination, km, raison). Tu calcules le % professionnel et tu l'appliques à tous tes frais : essence, assurance, entretien, immatriculation.</p>
<p><strong>2. Taux fixe ARC 2024</strong> — 73 ¢/km pour les 5 000 premiers km, 67 ¢/km ensuite.</p>
<p><span class="cat-chip">Frais de véhicule → journal de bord obligatoire</span></p>`,
    sources: [
      'ARC, Guide T4002 — Frais de véhicule à moteur',
      'ARC — Taux d\'indemnité kilométrique 2024 : 73 ¢ / 67 ¢'
    ]
  },
  {
    triggers: ['bureau', 'maison', 'domicile', 'home office', 'logement', 'loyer', 'hypothèque', 'hypotheque', 'appartement', 'maison', 'électricité', 'electricite', 'chauffage', 'internet'],
    response: `<p>Oui, si tu travailles régulièrement depuis la maison. Deux conditions : c'est ton lieu principal d'affaires, <em>ou</em> tu l'utilises exclusivement pour le travail.</p>
<p>Tu calcules : <strong>superficie bureau ÷ superficie totale</strong>. Ce % s'applique à :</p>
<p>→ Loyer (ou intérêts hypothécaires — pas le capital remboursé)<br>→ Électricité · Chauffage · Internet</p>
<p><span class="cat-chip">Bureau à domicile → % de superficie</span></p>
<p>Si tu es propriétaire, tu déduis les <em>intérêts</em> hypothécaires, pas le remboursement du capital.</p>`,
    sources: [
      'ARC, Guide T4002 — Bureau à domicile',
      'Revenu Québec — TP-80, Bureau à domicile'
    ]
  },
  {
    triggers: ['repas', 'restaurant', 'lunch', 'dîner', 'diner', 'souper', 'nourriture', 'représentation', 'representation', 'client repas'],
    response: `<p>Les repas d'affaires sont déductibles à <strong>50%</strong> — jamais 100%.</p>
<p>Condition : tu dois avoir eu une discussion d'affaires pendant le repas, ou c'est avec un client ou partenaire.</p>
<p><span class="cat-chip">Repas et représentation → 50% déductible</span></p>
<p>Garde ta facture + note le nom de la personne et le sujet discuté. En cas de vérification, c'est ce qui justifie la dépense.</p>`,
    sources: [
      'ARC, Guide T4002 — Repas et frais de représentation',
      'Revenu Québec — TP-80, Frais de représentation'
    ]
  },
  {
    triggers: ['tps', 'tvq', 'taxe', 'taxes', 'gst', 'qst', 'inscription taxe', 'numéro taxe', 'seuil taxe', 'percevoir'],
    response: `<p>Tu dois t'inscrire à la TPS/TVQ quand tes revenus dépassent <strong>30 000 $</strong> sur 4 trimestres consécutifs.</p>
<p><span class="cat-chip">Seuil obligatoire → 30 000 $ · 4 trimestres</span></p>
<p>En dessous ? Inscription volontaire possible et souvent recommandée — tu récupères la TPS/TVQ payée sur tes achats (CTI/RTI).</p>
<p>Une fois inscrit : tu factures TPS (5%) + TVQ (9,975%) à tes clients québécois, et tu rembourses la différence au gouvernement.</p>`,
    sources: [
      'ARC — Admissibilité à l\'inscription à la TPS/TVH',
      'Revenu Québec — Inscription à la TVQ, seuil de 30 000 $'
    ]
  },
  {
    triggers: ['formation', 'cours', 'conférence', 'conference', 'séminaire', 'seminaire', 'livre', 'abonnement', 'perfectionnement', 'diplôme', 'diplome', 'education'],
    response: `<p>Oui, si la formation est directement liée à tes activités professionnelles <em>actuelles</em>.</p>
<p>Exemples déductibles : logiciel que tu utilises, marketing si tu fais du marketing, revue spécialisée dans ton domaine.</p>
<p><span class="cat-chip">Formation professionnelle → 100% déductible</span></p>
<p>Non déductible : formation pour changer de carrière ou acquérir une qualification de base que tu n'avais pas encore.</p>`,
    sources: [
      'ARC, Guide T4002 — Formation et perfectionnement professionnels',
      'Revenu Québec — TP-80, Dépenses de formation'
    ]
  },
  {
    triggers: ['reer', 'rrsp', 'retraite', 'épargne retraite', 'epargne retraite', 'cotisation', 'régime épargne', 'regime epargne'],
    response: `<p>Le REER, c'est une déduction personnelle — pas une dépense d'entreprise. La distinction est importante.</p>
<p>Tu peux cotiser jusqu'à <strong>18% de ton revenu gagné de l'année précédente</strong>, max <strong>31 560 $</strong> pour 2024.</p>
<p><span class="cat-chip">REER 2024 → max 31 560 $ · date limite : 3 mars 2025</span></p>
<p>En tant que travailleur autonome, tu cotises toi-même — pas d'employeur qui contribue. D'où l'importance de planifier.</p>`,
    sources: [
      'ARC — Plafonds REER 2024',
      'Revenu Québec — REER, déductions admissibles'
    ]
  },
  {
    triggers: ['acompte', 'acomptes', 'provisionnel', 'provisionnels', 'versement', 'impôt acompte', 'impot acompte', 'paiement impôt'],
    response: `<p>Si tu dois payer plus de <strong>3 000 $</strong> d'impôt fédéral après déduction des retenues (ou 1 800 $ au Québec), tu dois payer des acomptes provisionnels.</p>
<p><span class="cat-chip">Acomptes → 4 versements : mars · juin · sept · déc</span></p>
<p>Dates 2025 : 17 mars · 16 juin · 15 septembre · 15 décembre.</p>
<p>Si tu ne paies pas, des intérêts s'accumulent. Meilleure stratégie : estimer tes impôts au début de l'année et diviser par 4.</p>`,
    sources: [
      'ARC — Acomptes provisionnels pour les particuliers',
      'Revenu Québec — Versements d\'acomptes provisionnels'
    ]
  },
  {
    triggers: ['logiciel', 'abonnement logiciel', 'saas', 'software', 'adobe', 'quickbooks', 'notion', 'microsoft', 'google workspace', 'dropbox'],
    response: `<p>Oui — les abonnements et logiciels utilisés pour ton travail sont déductibles à <strong>100%</strong>.</p>
<p><span class="cat-chip">Fournitures de bureau / logiciels → 100% déductible</span></p>
<p>Si tu utilises un logiciel aussi à titre personnel (ex. Adobe pour tes projets personnels), tu devrais estimer un % professionnel et ne déduire que ça.</p>`,
    sources: [
      'ARC, Guide T4002 — Fournitures et frais de bureau',
      'Revenu Québec — TP-80, Autres dépenses admissibles'
    ]
  },
  {
    triggers: ['ordinateur', 'laptop', 'mac', 'macbook', 'pc', 'tablette', 'ipad', 'écran', 'ecran', 'matériel', 'materiel', 'équipement', 'equipement'],
    response: `<p>L'ordinateur et les équipements sont traités comme des <strong>immobilisations</strong> — tu ne déduis pas le plein prix la première année.</p>
<p>La déduction se fait via la <strong>déduction pour amortissement (DPA)</strong>, habituellement en catégorie 10 (30%) ou catégorie 50 (55% pour l'informatique).</p>
<p><span class="cat-chip">Ordinateur → DPA catégorie 50 · 55% dégressif</span></p>
<p>Bonne nouvelle : en 2024–2025, la <em>passation en charges immédiate</em> permet souvent de déduire 100% l'année de l'achat pour les petites entreprises.</p>`,
    sources: [
      'ARC, Guide T4002 — Déduction pour amortissement (DPA)',
      'ARC — Passation en charges immédiate pour les petites entreprises'
    ]
  }
];

const DEFAULT_RESPONSE = {
  response: `<p>Bonne question. Pour répondre précisément, j'aurais besoin d'un peu plus de contexte.</p>
<p>Peux-tu me donner plus de détails — type de dépense, usage professionnel vs personnel, montant approximatif ?</p>
<p>En attendant, voici la règle générale : une dépense est déductible si elle est <strong>engagée pour gagner un revenu d'entreprise</strong> et si elle est <strong>raisonnable</strong> dans les circonstances.</p>`,
  sources: [
    'ARC, Guide T4002 — Dépenses d\'entreprise, règle générale',
    'Revenu Québec — TP-80, Revenus et dépenses d\'entreprise'
  ]
};

/* ---- Normalisation de texte pour la recherche ---- */
function normalize(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['']/g, "'");
}

function findAnswer(query) {
  const q = normalize(query);
  for (const item of KB) {
    if (item.triggers.some(t => q.includes(normalize(t)))) {
      return item;
    }
  }
  return DEFAULT_RESPONSE;
}

/* ---- Échappement HTML ---- */
function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---- Navigation entre vues ---- */
function showChat() {
  document.getElementById('landing').classList.add('hidden');
  document.getElementById('chat').classList.remove('hidden');
  setTimeout(() => {
    document.getElementById('questionInput').focus();
    lucide.createIcons();
  }, 50);
}

function showLanding() {
  document.getElementById('chat').classList.add('hidden');
  document.getElementById('landing').classList.remove('hidden');
}

function newConversation() {
  document.getElementById('messages').innerHTML = '';
  const welcome = document.getElementById('chatWelcome');
  if (welcome) {
    welcome.style.display = '';
    welcome.style.opacity = '1';
  }
  document.getElementById('questionInput').value = '';
  document.getElementById('questionInput').style.height = 'auto';
  document.getElementById('questionInput').focus();
}

/* ---- Questions rapides ---- */
function quickAsk(text) {
  document.getElementById('questionInput').value = text;
  sendMessage();
}

/* ---- Gestion du clavier ---- */
function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 160) + 'px';
}

/* ---- Envoi d'un message ---- */
async function sendMessage() {
  const input = document.getElementById('questionInput');
  const text = input.value.trim();
  if (!text) return;

  const sendBtn = document.getElementById('sendBtn');

  // Cacher l'écran de bienvenue
  const welcome = document.getElementById('chatWelcome');
  if (welcome) {
    welcome.style.transition = 'opacity 200ms ease-out';
    welcome.style.opacity = '0';
    setTimeout(() => { welcome.style.display = 'none'; }, 200);
  }

  appendUserMessage(text);
  input.value = '';
  input.style.height = 'auto';
  sendBtn.disabled = true;

  const typingId = showTyping();

  // Essayer l'API Flask — fallback sur la base locale si indisponible
  let answer;
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: text }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    answer = { response: data.answer, sources: data.sources || [] };
  } catch (_) {
    // API non disponible → base locale
    await sleep(700 + Math.random() * 600);
    const local = findAnswer(text);
    answer = { response: local.response, sources: local.sources };
  }

  removeTyping(typingId);
  appendAgentMessage(answer.response, answer.sources);

  sendBtn.disabled = false;
  input.focus();
}

/* ---- Affichage des messages ---- */
function appendUserMessage(text) {
  const messages = document.getElementById('messages');
  const row = document.createElement('div');
  row.className = 'msg-row user';
  row.innerHTML = `
    <span class="msg-sender">Toi</span>
    <div class="msg-bubble">${escapeHtml(text)}</div>
  `;
  messages.appendChild(row);
  scrollToBottom();
}

function appendAgentMessage(html, sources) {
  const messages = document.getElementById('messages');
  const row = document.createElement('div');
  row.className = 'msg-row agent';

  const sourcesHtml = sources.length
    ? `<div class="msg-source">${sources.map(s => `· ${escapeHtml(s)}`).join('<br>')}</div>`
    : '';

  row.innerHTML = `
    <span class="msg-sender">comptable de poche</span>
    <div class="msg-bubble">${html}</div>
    ${sourcesHtml}
  `;
  messages.appendChild(row);
  scrollToBottom();
}

/* ---- Indicateur de frappe ---- */
function showTyping() {
  const messages = document.getElementById('messages');
  const id = 'typing-' + Date.now();
  const row = document.createElement('div');
  row.className = 'typing-row';
  row.id = id;
  row.innerHTML = `
    <span class="msg-sender">comptable de poche</span>
    <div class="typing-dots">
      <span></span><span></span><span></span>
    </div>
  `;
  messages.appendChild(row);
  scrollToBottom();
  return id;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

/* ---- Utilitaires ---- */
function scrollToBottom() {
  const area = document.getElementById('chatArea');
  if (area) area.scrollTop = area.scrollHeight;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* ---- Init ---- */
document.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
});
