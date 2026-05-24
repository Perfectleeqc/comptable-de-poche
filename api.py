"""
Comptable de poche — Backend Flask
Connecte le site web au skill comptabilité via l'API Anthropic.

Usage :
  set ANTHROPIC_API_KEY=sk-ant-...
  python api.py

L'API écoute sur http://localhost:5001
"""

import os
import json
from pathlib import Path
from flask import Flask, request, jsonify
from flask_cors import CORS
import anthropic
from dotenv import load_dotenv

# Charger la clé depuis le fichier .env dans le même dossier que api.py
load_dotenv(Path(__file__).parent / ".env")

app = Flask(__name__)
CORS(app)  # Permet les appels depuis le navigateur (localhost:3456)

# ── Chargement du skill comme system prompt ───────────────────────────
SKILL_PATH = os.path.join(
    os.path.expanduser("~"),
    r"AppData\Roaming\Claude\local-agent-mode-sessions\skills-plugin"
    r"\41a5a68f-6991-4556-9cbd-7e488e9be505"
    r"\924f2cf4-3ada-4a4a-b577-3fa918025a39"
    r"\skills\comptabilite-travailleur-autonome-qc\SKILL.md"
)

def load_skill():
    try:
        with open(SKILL_PATH, "r", encoding="utf-8") as f:
            content = f.read()
        # Retirer le bloc de métadonnées YAML (entre les --- du début)
        if content.startswith("---"):
            parts = content.split("---", 2)
            if len(parts) >= 3:
                return parts[2].strip()
        return content
    except FileNotFoundError:
        print(f"[AVERTISSEMENT] Skill non trouvé à : {SKILL_PATH}")
        return "Tu es un assistant comptable spécialisé pour les travailleurs autonomes du Québec."

SKILL_CONTENT = load_skill()

SYSTEM_PROMPT = SKILL_CONTENT + """

---

## Instructions de format pour l'API web

Tu es le Comptable de Poche. Réponds à la question fiscale posée.

Réponds UNIQUEMENT en JSON valide, sans texte avant ni après, sans bloc markdown :

{
  "answer": "<p>Réponse en HTML ici.</p>",
  "sources": ["Source 1", "Source 2"]
}

Règles pour le champ answer :
- Utilise <p> pour chaque paragraphe (2 à 4 paragraphes max)
- <strong> pour les montants, pourcentages et règles clés
- Pour mettre en évidence une catégorie/règle : <span class="cat-chip">Catégorie → règle</span>
- Tutoiement, ton direct et québécois, exemples chiffrés quand utile

Règles pour le champ sources :
- 1 à 3 sources officielles (ARC ou Revenu Québec)
- Format : "ARC, Guide T4002 — Titre de la section"
- Format : "Revenu Québec — Formulaire TP-80, Section"
"""

# ── Client Anthropic ───────────────────────────────────────────────────
def get_client():
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise ValueError("Variable d'environnement ANTHROPIC_API_KEY manquante.")
    return anthropic.Anthropic(api_key=api_key)


# ── Routes ─────────────────────────────────────────────────────────────
@app.route("/api/question", methods=["POST"])
def question():
    data = request.get_json(force=True, silent=True)
    if not data or not data.get("question", "").strip():
        return jsonify({"error": "Question manquante ou vide."}), 400

    user_question = data["question"].strip()

    try:
        client = get_client()
        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_question}],
        )
        raw = message.content[0].text.strip()

        # Nettoyer si Claude a quand même mis un bloc ```json ... ```
        if raw.startswith("```"):
            lines = raw.split("\n")
            raw = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])

        parsed = json.loads(raw)

        # Validation minimale de la structure
        if "answer" not in parsed:
            raise ValueError("Champ 'answer' absent de la réponse.")

        return jsonify({
            "answer": parsed.get("answer", ""),
            "sources": parsed.get("sources", []),
        })

    except ValueError as e:
        return jsonify({"error": str(e)}), 500
    except json.JSONDecodeError:
        # Fallback : retourner le texte brut si le JSON est mal formé
        return jsonify({"answer": f"<p>{raw}</p>", "sources": []})
    except Exception as e:
        return jsonify({"error": f"Erreur serveur : {str(e)}"}), 500


@app.route("/api/health", methods=["GET"])
def health():
    api_key_ok = bool(os.environ.get("ANTHROPIC_API_KEY"))
    return jsonify({
        "status": "ok",
        "api_key_configured": api_key_ok,
        "skill_loaded": len(SKILL_CONTENT) > 100,
    })


# ── Lancement ──────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("── Comptable de poche API ──────────────────────")
    print(f"Skill chargé : {len(SKILL_CONTENT)} caractères")
    print(f"Clé API configurée : {'Oui' if os.environ.get('ANTHROPIC_API_KEY') else 'NON — set ANTHROPIC_API_KEY=...'}")
    print("Écoute sur : http://localhost:5001")
    print("────────────────────────────────────────────────")
    app.run(debug=True, port=5001)
