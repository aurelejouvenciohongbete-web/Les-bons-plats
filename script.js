"use strict";

console.log("Bienvenue sur ATIEKE À LA BÉNINOISE !");

const menu = document.querySelector(".menu");
const menuPlats = document.querySelector(".menu-plats");
const cartesPlats = Array.from(document.querySelectorAll(".plat"));
const CLE_PANIER = "atieke_panier";

if (!menu || !menuPlats || cartesPlats.length === 0) {
    console.error("Erreur : le menu des plats est introuvable.");
} else {
    const plats = cartesPlats.map((carte, index) => {
        const titre = carte.querySelector("h3");
        const textePrix = carte.querySelector("p");
        const nom = titre ? titre.textContent.trim() : "";
        const prix = textePrix
            ? Number(textePrix.textContent.replace(/[^\d]/g, ""))
            : 0;

        if (!nom || !Number.isFinite(prix) || prix <= 0) {
            throw new Error(`Informations incorrectes pour le plat ${index + 1}.`);
        }

        return {
            id: index + 1,
            nom,
            prix,
            element: carte
        };
    });

    const formaterPrix = (prix) =>
        `${prix.toLocaleString("fr-FR")} FCFA`;

    const recherche = document.createElement("input");
    recherche.type = "search";
    recherche.placeholder = "Rechercher un plat...";
    recherche.setAttribute("aria-label", "Rechercher un plat");
    menu.insertBefore(recherche, menuPlats);

    recherche.addEventListener("input", () => {
        const terme = recherche.value.trim().toLocaleLowerCase("fr");
        plats.forEach((plat) => {
            plat.element.hidden =
                !plat.nom.toLocaleLowerCase("fr").includes(terme);
        });
    });

    plats.forEach((plat) => {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.textContent = "Commander";
        bouton.addEventListener("click", () => ajouterAuPanier(plat.id));
        plat.element.appendChild(bouton);
    });

    const panierSection = document.createElement("section");
    panierSection.className = "panier";
    panierSection.innerHTML = `
        <h2>Mon panier</h2>
        <div class="panier-contenu"></div>
        <p class="panier-total">Total : 0 FCFA</p>
        <button type="button" class="vider-panier">Vider le panier</button>
        <button type="button" class="commander-panier">Passer la commande</button>
    `;
    menu.appendChild(panierSection);

    const panierContenu = panierSection.querySelector(".panier-contenu");
    const panierTotal = panierSection.querySelector(".panier-total");
    const boutonVider = panierSection.querySelector(".vider-panier");
    const boutonCommander = panierSection.querySelector(".commander-panier");

    let panier = chargerPanier();

    function chargerPanier() {
        try {
            const donnees = JSON.parse(localStorage.getItem(CLE_PANIER));
            if (!Array.isArray(donnees)) return [];

            return donnees.filter((article) =>
                article &&
                plats.some((plat) => plat.id === article.id) &&
                Number.isSafeInteger(article.quantite) &&
                article.quantite > 0
            );
        } catch (erreur) {
            console.error("Erreur de récupération du panier :", erreur);
            return [];
        }
    }

    function sauvegarderPanier() {
        try {
            localStorage.setItem(CLE_PANIER, JSON.stringify(panier));
        } catch (erreur) {
            console.error("Erreur de sauvegarde du panier :", erreur);
            alert("Impossible de sauvegarder le panier.");
        }
    }

    function trouverPlat(id) {
        return plats.find((plat) => plat.id === id);
    }

    function ajouterAuPanier(id) {
        const article = panier.find((element) => element.id === id);
        if (article) {
            article.quantite += 1;
        } else {
            panier.push({ id, quantite: 1 });
        }
        sauvegarderPanier();
        afficherPanier();
    }

    function modifierQuantite(id, variation) {
        const article = panier.find((element) => element.id === id);
        if (!article) return;

        article.quantite += variation;
        if (article.quantite <= 0) {
            supprimerDuPanier(id);
            return;
        }

        sauvegarderPanier();
        afficherPanier();
    }

    function supprimerDuPanier(id) {
        panier = panier.filter((article) => article.id !== id);
        sauvegarderPanier();
        afficherPanier();
    }

    function calculerTotal() {
        return panier.reduce((total, article) => {
            const plat = trouverPlat(article.id);
            return plat ? total + plat.prix * article.quantite : total;
        }, 0);
    }

    function afficherPanier() {
        panierContenu.replaceChildren();

        if (panier.length === 0) {
            const message = document.createElement("p");
            message.textContent = "Votre panier est vide.";
            panierContenu.appendChild(message);
        }

        panier.forEach((article) => {
            const plat = trouverPlat(article.id);
            if (!plat) return;

            const ligne = document.createElement("div");
            ligne.className = "panier-article";

            const nom = document.createElement("h3");
            nom.textContent = plat.nom;

            const prix = document.createElement("p");
            prix.textContent = `Prix unitaire : ${formaterPrix(plat.prix)}`;

            const quantite = document.createElement("p");
            quantite.textContent = `Quantité : ${article.quantite}`;

            const sousTotal = document.createElement("p");
            sousTotal.textContent =
                `Sous-total : ${formaterPrix(plat.prix * article.quantite)}`;

            const diminuer = document.createElement("button");
            diminuer.type = "button";
            diminuer.textContent = "-";
            diminuer.setAttribute("aria-label", `Réduire ${plat.nom}`);
            diminuer.addEventListener("click", () =>
                modifierQuantite(article.id, -1)
            );

            const augmenter = document.createElement("button");
            augmenter.type = "button";
            augmenter.textContent = "+";
            augmenter.setAttribute("aria-label", `Ajouter ${plat.nom}`);
            augmenter.addEventListener("click", () =>
                modifierQuantite(article.id, 1)
            );

            const supprimer = document.createElement("button");
            supprimer.type = "button";
            supprimer.textContent = "Supprimer";
            supprimer.addEventListener("click", () =>
                supprimerDuPanier(article.id)
            );

            ligne.append(
                nom,
                prix,
                quantite,
                sousTotal,
                diminuer,
                augmenter,
                supprimer
            );
            panierContenu.appendChild(ligne);
        });

        panierTotal.textContent = `Total : ${formaterPrix(calculerTotal())}`;
        boutonCommander.disabled = panier.length === 0;
        boutonVider.disabled = panier.length === 0;
    }

    boutonVider.addEventListener("click", () => {
        if (
            panier.length > 0 &&
            confirm("Voulez-vous vraiment vider votre panier ?")
        ) {
            panier = [];
            sauvegarderPanier();
            afficherPanier();
        }
    });

    const formulaireSection = document.createElement("section");
    formulaireSection.className = "formulaire-commande";
    formulaireSection.hidden = true;
    formulaireSection.innerHTML = `
        <h2>Informations du client</h2>
        <form class="formulaire-client">
            <label for="nom-client">Nom complet</label>
            <input type="text" id="nom-client" name="nom"
                   autocomplete="name" required>
            <label for="adresse-client">Adresse de livraison</label>
            <textarea id="adresse-client" name="adresse"
                      autocomplete="street-address" required></textarea>
            <button type="submit">Confirmer ma commande</button>
            <button type="button" class="annuler-commande">Annuler</button>
        </form>
    `;
    menu.appendChild(formulaireSection);

    const formulaire = formulaireSection.querySelector(".formulaire-client");
    const boutonAnnuler =
        formulaireSection.querySelector(".annuler-commande");

    boutonCommander.addEventListener("click", () => {
        if (panier.length === 0) return;
        formulaireSection.hidden = false;
        formulaireSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    boutonAnnuler.addEventListener("click", () => {
        formulaire.reset();
        formulaireSection.hidden = true;
    });

    formulaire.addEventListener("submit", (evenement) => {
        evenement.preventDefault();
        if (panier.length === 0) {
            alert("Votre panier est vide.");
            return;
        }

        const nomClient = formulaire.elements.nom.value.trim();
        const adresse = formulaire.elements.adresse.value.trim();
        if (!nomClient || !adresse) {
            alert("Veuillez remplir tous les champs.");
            return;
        }

        const total = calculerTotal();
        const lignes = panier.map((article) => {
            const plat = trouverPlat(article.id);
            return `- ${plat.nom}\nQuantité : ${article.quantite}\nSous-total : ${formaterPrix(plat.prix * article.quantite)}`;
        });
        const recapitulatif = lignes.join("\n");
        const message =
            `COMMANDE - ATIEKE À LA BÉNINOISE\n\n` +
            `Client : ${nomClient}\nAdresse : ${adresse}\n\n` +
            `Détails de la commande :\n${recapitulatif}\n\n` +
            `Montant total : ${formaterPrix(total)}`;

        const confirme = confirm(
            `VÉRIFICATION DE VOTRE COMMANDE\n\n` +
            `Client : ${nomClient}\nAdresse : ${adresse}\n\n` +
            `Articles :\n${recapitulatif}\n\n` +
            `Total : ${formaterPrix(total)}\n\n` +
            "Confirmez-vous votre commande ?"
        );
        if (!confirme) return;

        const resultat = document.createElement("section");
        resultat.className = "confirmation-commande";

        const titre = document.createElement("h2");
        titre.textContent = "Commande confirmée";

        const details = document.createElement("pre");
        details.textContent = message;

        const information = document.createElement("p");
        information.textContent =
            "Votre commande a été confirmée sur cette page. " +
            "Elle n'a pas encore été transmise au restaurateur.";

        resultat.append(titre, details, information);
        formulaireSection.replaceChildren(resultat);
        console.log("Récapitulatif de commande :", {
            client: nomClient,
            adresse,
            articles: panier,
            montantTotal: total
        });
    });

    afficherPanier();
    console.log("Le système de commande est opérationnel.");
}
