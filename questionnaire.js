/* ============================================
   QUESTIONNAIRE D'ORIENTATION — code commun
   Utilisé par sommeil.html, sexologie.html et tabacologie.html.

   Chaque page déclare sa configuration dans window.CONFIG_QUESTIONNAIRE
   (questions, seuils, messages, titre), puis charge ce fichier.

   CONFIDENTIALITÉ : rien n'est envoyé ni enregistré. Les réponses, le nom
   et le prénom restent dans la page, sur l'appareil du patient. Le seul
   moyen de les transmettre est d'imprimer le document (ou de l'enregistrer
   en PDF) et de l'apporter en consultation.
   ============================================ */

(function () {
  "use strict";

  const CONFIG = window.CONFIG_QUESTIONNAIRE;
  if (!CONFIG) return;

  // Réponses possibles, identiques pour tous les questionnaires
  const REPONSES = [
    { label: "Oui", points: 2 },
    { label: "Parfois", points: 1 },
    { label: "Non", points: 0 }
  ];

  // Classe posée sur <body> quand un résultat est affiché :
  // elle active la feuille d'impression du récapitulatif (voir style.css)
  const CLASSE_IMPRESSION = "impression-questionnaire";

  /* ── Éléments de la page ── */
  const el = (id) => document.getElementById(id);
  const elQuestions = el("quizQuestions");
  const elFooter = el("quizFooter");
  const elSubmit = el("quizSubmit");
  const elProgress = el("quizProgress");
  const elForm = el("quizForm");
  const elResult = el("quizResult");
  const elBox = el("resultBox");
  const elNom = el("patientNom");
  const elPrenom = el("patientPrenom");

  /* ── Profil (sexologie : questions différentes pour les femmes et les hommes) ── */
  const avecProfil = !!CONFIG.questionsParProfil;
  let profil = null;
  let QUESTIONS = avecProfil ? [] : CONFIG.questions;

  /* ============================================
     CONSTRUCTION DES QUESTIONS
     ============================================ */
  function construireQuestions() {
    elQuestions.innerHTML = "";
    QUESTIONS.forEach((q, i) => {
      const bloc = document.createElement("div");
      bloc.className = "quiz-q";
      const p = document.createElement("p");
      p.textContent = (i + 1) + ". " + q.texte;
      const choix = document.createElement("div");
      choix.className = "quiz-choix";
      choix.setAttribute("role", "radiogroup");
      REPONSES.forEach((r, j) => {
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "q" + i;
        input.value = j;
        input.addEventListener("change", majProgression);
        const span = document.createElement("span");
        span.textContent = r.label;
        label.appendChild(input);
        label.appendChild(span);
        choix.appendChild(label);
      });
      bloc.appendChild(p);
      bloc.appendChild(choix);
      elQuestions.appendChild(bloc);
    });
    // Sans profil choisi (sexologie), le bouton de validation reste caché
    if (elFooter) elFooter.style.display = QUESTIONS.length ? "flex" : "none";
    majProgression();
  }

  // Choix du profil : les questions sont (re)générées, les réponses précédentes effacées
  if (avecProfil) {
    document.querySelectorAll('input[name="profil"]').forEach(radio => {
      radio.addEventListener("change", () => {
        profil = radio.value;
        QUESTIONS = CONFIG.questionsParProfil[profil] || [];
        construireQuestions();
      });
    });
  }

  function nbRepondues() {
    return QUESTIONS.filter((_, i) => document.querySelector('input[name="q' + i + '"]:checked')).length;
  }

  function majProgression() {
    const n = nbRepondues();
    elProgress.textContent = n + " / " + QUESTIONS.length + " questions répondues";
    elSubmit.disabled = QUESTIONS.length === 0 || n < QUESTIONS.length;
  }

  /* ============================================
     CALCUL DU SCORE (seuils et poids définis par chaque page)
     ============================================ */
  function calculer() {
    let score = 0;
    let max = 0;
    let alerte = false;
    const reponses = [];

    QUESTIONS.forEach((q, i) => {
      const coche = document.querySelector('input[name="q' + i + '"]:checked');
      const rep = REPONSES[Number.parseInt(coche.value, 10)];
      score += rep.points * q.poids;
      max += REPONSES[0].points * q.poids;
      reponses.push({ texte: q.texte, reponse: rep.label });
      if (q.alerte && rep.label === "Oui") alerte = true;
    });

    let niveau = "faible";
    if (score >= CONFIG.seuilEleve) niveau = "eleve";
    else if (score >= CONFIG.seuilMoyen) niveau = "moyen";

    return { score, max, niveau, reponses, alerte };
  }

  /* ============================================
     RÉCAPITULATIF (affiché à l'écran et imprimé)
     ============================================ */
  function dateDuJour() {
    return new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  // Nom et prénom facultatifs : affichés sur le document seulement s'ils sont remplis
  function majIdentite() {
    const nom = elNom.value.trim();
    const prenom = elPrenom.value.trim();
    const parties = [];
    if (nom) parties.push("Nom : " + nom);
    if (prenom) parties.push("Prénom : " + prenom);
    const elPatient = el("recapPatient");
    elPatient.textContent = parties.join(" — ");
    elPatient.hidden = parties.length === 0;
  }
  [elNom, elPrenom].forEach(champ => champ.addEventListener("input", majIdentite));

  function afficherRecapitulatif(r) {
    el("recapTitre").textContent = CONFIG.titre;
    el("recapDate").textContent = "Date : " + dateDuJour();
    majIdentite();

    // Profil (sexologie uniquement)
    const elProfil = el("recapProfil");
    if (avecProfil && profil) {
      elProfil.textContent = "Profil : " + (CONFIG.libellesProfil[profil] || profil);
      elProfil.hidden = false;
    } else {
      elProfil.hidden = true;
    }

    // Chaque question avec la réponse donnée (textContent : aucun HTML injecté)
    const liste = el("recapListe");
    liste.innerHTML = "";
    r.reponses.forEach(item => {
      const li = document.createElement("li");
      const q = document.createElement("span");
      q.className = "recap-q";
      q.textContent = item.texte;
      const rep = document.createElement("strong");
      rep.className = "recap-r";
      rep.textContent = item.reponse;
      li.appendChild(q);
      li.appendChild(document.createTextNode(" "));
      li.appendChild(rep);
      liste.appendChild(li);
    });

    el("recapScore").textContent = "Score : " + r.score + " / " + r.max;
  }

  /* ============================================
     VALIDATION, IMPRESSION, REMISE À ZÉRO
     ============================================ */
  elSubmit.addEventListener("click", () => {
    const r = calculer();
    const m = CONFIG.messages[r.niveau];

    // Message de résultat existant (textes et seuils propres à chaque page)
    el("resultScore").textContent = "Score : " + r.score + " / " + r.max;
    el("resultTitre").textContent = m.titre;
    el("resultTexte").textContent = m.texte;
    el("resultAlerte").textContent = (r.alerte && CONFIG.messageAlerte) ? CONFIG.messageAlerte : "";
    elBox.className = "result-box niveau-" + r.niveau;

    afficherRecapitulatif(r);

    elForm.style.display = "none";
    elResult.classList.add("visible");
    document.body.classList.add(CLASSE_IMPRESSION);
    elResult.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Impression ou enregistrement en PDF (boîte de dialogue du navigateur)
  el("btnImprimer").addEventListener("click", () => {
    el("recapDate").textContent = "Date : " + dateDuJour();
    window.print();
  });

  // Effacer : réponses, nom, prénom et profil sont effacés, retour au début
  el("btnFermer").addEventListener("click", () => {
    document.querySelectorAll("#quizForm input").forEach(i => { i.checked = false; });
    elNom.value = "";
    elPrenom.value = "";
    majIdentite();
    el("recapListe").innerHTML = "";
    document.body.classList.remove(CLASSE_IMPRESSION);
    if (avecProfil) {
      profil = null;
      QUESTIONS = [];
    }
    construireQuestions();
    elResult.classList.remove("visible");
    elForm.style.display = "block";
    el("questionnaire").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  construireQuestions();
})();
