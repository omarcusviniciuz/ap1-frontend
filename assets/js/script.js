/*
Starter da Aula 4 — completo

Ordem implementada:
1. Selecionar os elementos do DOM.
2. Criar a funcao validateTitle(title).
3. Criar o array items e o contador nextId.
4. Criar a funcao createStudyItem(item).
5. Tratar o submit do formulario.
6. Tratar o click da lista para remover itens com delegacao.
7. Consumo de API + recarregar última busca.
*/

// ─── Estado global ────────────────────────────────────────────
const items = [];
let nextId    = 1;
let lastUserId = "";          

// ─── Seletores do DOM ─────────────────────────────────────────
const form     = document.getElementById("study-form");
const input    = document.getElementById("study-input");
const feedback = document.getElementById("feedback");

const apiForm         = document.getElementById("api-form");
const apiUserIdInput  = document.getElementById("api-user-id");
const apiFeedback     = document.getElementById("api-feedback");
const statusMessage   = document.getElementById("status-message");
const reloadButton    = document.getElementById("reload-button");


const apiSubmitButton = apiForm.querySelector('button[type="submit"]');

const list       = document.getElementById("study-list");
const emptyState = document.getElementById("empty-state");

// ─── Utilitários de feedback ──────────────────────────────────

function setFeedback(message, type = "") {
    feedback.textContent = message;
    feedback.className   = "feedback";
    if (type) feedback.classList.add(`feedback--${type}`);
}

function setApiFeedback(message, type = "") {
    apiFeedback.textContent = message;
    apiFeedback.className   = "feedback";
    if (type) apiFeedback.classList.add(`feedback--${type}`);
}

function setStatusMessage(message) {
    statusMessage.textContent = message;
}

// ─── Validação ────────────────────────────────────────────────

function validateTitle(title) {
    if (title.length === 0) return "Digite uma atividade";
    if (title.length < 3)   return "Use pelo menos 3 caracteres";
    return "";
}

// ─── Estado de carregamento da API ────────────────────────────

function setApiLoading(isLoading) {
    apiSubmitButton.disabled = isLoading;
    reloadButton.disabled    = isLoading;
    apiUserIdInput.disabled  = isLoading;

    apiSubmitButton.textContent = isLoading ? "Buscando..."     : "Buscar Sugestões";
    reloadButton.textContent    = isLoading ? "Atualizando..." : "Recarregar última busca";
}

// ─── Criação de elemento <li> ─────────────────────────────────

function createStudyItem(item) {
    const li = document.createElement("li");
    li.className  = "study-item";
    li.dataset.id = String(item.id);

    const title = document.createElement("p");
    title.className   = "study-item__title";
    title.textContent = item.title;

    const content = document.createElement("div");
    content.className = "study-item__content";

    const top = document.createElement("div");
    top.className = "study-item__top";

    const badge = document.createElement("span");
    badge.className   = item.source === "api" ? "badge badge--api" : "badge badge--manual";
    badge.textContent = item.source === "api" ? "API" : "Manual";

    const meta = document.createElement("p");
    meta.className = "study-item__meta";

    if (item.source === "api") {
        const statusLabel = item.completed ? "concluída" : "pendente";
        meta.textContent  = `Sugestão remota | userId: ${item.userId} | ${statusLabel}`;
    } else {
        meta.textContent = "Item criado manualmente";
    }

    const removeButton = document.createElement("button");
    removeButton.type           = "button";
    removeButton.className      = "btn btn--danger";
    removeButton.textContent    = "Remover";
    removeButton.dataset.action = "remove";

    top.append(title, badge);
    content.append(top, meta);
    li.append(content, removeButton);

    return li;
}

// ─── Renderização ─────────────────────────────────────────────

function renderList() {
    list.replaceChildren();

    if (items.length === 0) {
        emptyState.hidden = false;
        return; 
    }

    emptyState.hidden = true;

    items.forEach((item) => {
        list.appendChild(createStudyItem(item));
    });
}

// ─── Formulário manual ────────────────────────────────────────

function handleFormSubmit(event) {
    event.preventDefault();

    const title        = input.value.trim();
    const errorMessage = validateTitle(title);

    if (errorMessage) {
        setFeedback(errorMessage, "error");
        return; 
    }

    items.unshift({
        id:     nextId++,
        title,
        source: "manual"  
    });

    form.reset();
    input.focus();
    setFeedback("Item adicionado com sucesso!", "success");
    renderList();
}

// ─── Delegação de clique na lista (remover) ───────────────────

function handleListClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const itemElement = button.closest(".study-item");
    if (!itemElement) return;

    const id    = Number(itemElement.dataset.id);
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return;

    const removedTitle = items[index].title;
    items.splice(index, 1);
    setFeedback(`Item removido: ${removedTitle}.`, "success");
    renderList();
}

// ─── Consumo de API ───────────────────────────────────────────

async function fetchSuggestions(userId) {
    setApiLoading(true);
    setApiFeedback("Carregando sugestões da API...");
    setStatusMessage("");

    const url = userId
        ? `https://jsonplaceholder.typicode.com/todos?userId=${userId}`
        : "https://jsonplaceholder.typicode.com/todos";

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Erro ${response.status}: ${response.statusText}`);
        }

        const todos = await response.json();

        if (todos.length === 0) {
            setApiFeedback("Nenhuma sugestão encontrada para este userId.", "error");
            return;
        }

        todos.forEach((todo) => {
            items.unshift({
                id:        nextId++,
                title:     todo.title,
                source:    "api",
                userId:    todo.userId,
                completed: todo.completed
            });
        });

        setApiFeedback(`${todos.length} sugestão(ões) adicionada(s)!`, "success");
        setStatusMessage(`Última busca: userId="${userId || "todos"}"`);
        renderList();

    } catch (error) {
        setApiFeedback(`Erro ao buscar dados: ${error.message}`, "error");
        console.error(error);
    } finally {
        setApiLoading(false);
    }
}

// ─── Submit do formulário de API ──────────────────────────────

function handleApiFormSubmit(event) {
    event.preventDefault();

    const userId = apiUserIdInput.value.trim();
    lastUserId   = userId;   // salva para o reload
    apiForm.dataset.searched = "true";

    fetchSuggestions(userId);
}

// ─── Recarregar última busca ──────────────────────────────────

function handleReload() {
    if (!apiForm.dataset.searched) {
        setApiFeedback("Nenhuma busca realizada ainda.", "error");
        return;
    }
    fetchSuggestions(lastUserId);
}

// ─── Ligar eventos ────────────────────────────────────────────

form.addEventListener("submit", handleFormSubmit);
list.addEventListener("click",  handleListClick);
apiForm.addEventListener("submit", handleApiFormSubmit);
reloadButton.addEventListener("click", handleReload);

input.addEventListener("input", () => {
    if (feedback.classList.contains("feedback--error")) {
        setFeedback("");
    }
});

// ─── Primeira renderização ────────────────────────────────────
renderList();