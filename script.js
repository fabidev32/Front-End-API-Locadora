// script.js (Código Completo Atualizado)

const API_BASE_URL = 'https://localhost:3000'; // Mantendo sua URL base
let currentView = 'login';
let allEntitiesData = {
    clientes: [],
    veiculos: [],
    funcionarios: [],
    fabricantes: [],
    alugueis: [],
};
let isEditing = false;
let dataToEdit = null;
// Variável removida pois o login é simulado. Em um cenário real, seria necessário.
// let authToken = ''; 


/**
 * @param {string} entity 
 * @param {string} message 
 * @param {string} type 
 */
function showAlert(entity, message, type) {
    const alertArea = document.getElementById(`alert-area-${entity}`);
    if (!alertArea) return;
    
    const alertClass = type === 'success' ? 'alert-success-custom' : `alert-${type}`;
    alertArea.innerHTML = `
        <div class="alert ${alertClass} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
}

/**
 * @param {string} viewName 
 */
function showView(viewName) {
    currentView = viewName;
    const container = document.getElementById('view-container');
    const template = document.getElementById(`${viewName}-template`);
    
    if (!template) {
        container.innerHTML = `<div class="alert alert-warning">Template para "${viewName}" não encontrado.</div>`;
        return;
    }

    container.innerHTML = '';
    const clone = template.content.cloneNode(true);
    container.appendChild(clone);
    
    // ➡️ LÓGICA EXPANDIDA PARA NOVAS ENTIDADES
    if (['clientes', 'veiculos', 'funcionarios', 'fabricantes', 'alugueis'].includes(viewName)) {
        fetchAndRenderData(viewName);
    }
}

/**
 * @param {string} entity 
 * @param {object} data 
 */
function showForm(entity, data = null) {
    const container = document.getElementById('view-container');
    const formTemplate = document.getElementById(`${entity}-form-template`);

    if (!formTemplate) {
         showAlert(entity, `Formulário para ${entity} não implementado.`, 'info');
         return;
    }

    container.innerHTML = '';
    container.appendChild(formTemplate.content.cloneNode(true));
    
    const formTitle = document.getElementById(`${entity}-form-title`);
    const submitBtn = document.getElementById(`${entity}-submit-btn`);
    const form = document.getElementById(`${entity}-crud-form`);
    const formMessage = document.getElementById('form-message');
    
    formMessage.classList.add('d-none');
    form.reset();

    if (data) {
        isEditing = true;
        dataToEdit = data;
        formTitle.textContent = `Editar ${entity.charAt(0).toUpperCase() + entity.slice(1)}`;
        submitBtn.innerHTML = '<i class="bi bi-save me-2"></i> Salvar Edição';
        
        // Carrega dados no formulário (Clientes é o único form template que você forneceu)
        if (entity === 'clientes') {
            document.getElementById(`${entity}-id`).value = data.id;
            document.getElementById(`${entity}-nome`).value = data.nome;
            document.getElementById(`${entity}-cpf`).value = data.cpf;
            document.getElementById(`${entity}-email`).value = data.email;
        }
    } else {
        isEditing = false;
        dataToEdit = null;
        formTitle.textContent = `Novo ${entity.charAt(0).toUpperCase() + entity.slice(1)}`;
        submitBtn.innerHTML = '<i class="bi bi-save me-2"></i> Cadastrar';
    }
}


/**
 * @param {string} url 
 * @param {object} options 
 * @returns {Promise<any>} 
 */
async function apiFetch(url, options = {}) {
    let attempts = 0;
    
    // Garante que o método e headers sejam sempre configurados para JSON
    const fetchOptions = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    };
    
    while (attempts < 3) { 
        try {
            const response = await fetch(url, fetchOptions);
            if (!response.ok) {
                let errorBody = await response.text();
                try {
                    const jsonError = JSON.parse(errorBody);
                    if (jsonError.errors) {
                        errorBody = Object.values(jsonError.errors).flat().join(' | ');
                    } else if (jsonError.title) {
                        errorBody = jsonError.title;
                    }
                } catch (e) {
                }
                throw new Error(`Status ${response.status}: ${errorBody || response.statusText}`);
            }
            return fetchOptions.method === 'DELETE' ? true : response.status === 204 ? true : await response.json();
        } catch (error) {
            attempts++;
            if (attempts >= 3) {
                throw new Error(`Falha na API após 3 tentativas. Verifique o servidor. Detalhes: ${error.message}`);
            }
            await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempts - 1) * 1000));
        }
    }
}

/**
 * @param {string} entity 
 */
async function fetchAndRenderData(entity) {
    const loadingMsgEl = document.getElementById(`${entity}-loading-message`);
    const tableBodyEl = document.getElementById(`${entity}-table-body`);
    const alertArea = document.getElementById(`alert-area-${entity}`);

    if (loadingMsgEl) loadingMsgEl.textContent = `Carregando ${entity}...`;
    if (tableBodyEl) tableBodyEl.innerHTML = '';
    if (alertArea) alertArea.innerHTML = '';

    try {
        // Ajuste no endpoint: usa o nome da entidade para a rota
        const endpoint = `${API_BASE_URL}/${entity}`;
        
        const data = await apiFetch(endpoint, { method: 'GET' });
        allEntitiesData[entity] = data; 
        
        // Chama o filtro, que por sua vez chama o render
        filterData(entity); 
        
        showAlert(entity, `Dados de ${entity.toUpperCase()} carregados com sucesso.`, 'success');
    } catch (error) {
        if (loadingMsgEl) loadingMsgEl.textContent = 'Falha ao carregar dados.';
        showAlert(entity, `Erro de API: ${error.message}`, 'danger');
    }
}

/**
 * @param {string} entity 
 */
function filterData(entity) {
    const tableBodyEl = document.getElementById(`${entity}-table-body`);
    if (!tableBodyEl) return;

    const rawData = allEntitiesData[entity];
    let filteredData = rawData;

    // --- LÓGICA DE FILTRO EXPANDIDA ---
    if (entity === 'clientes') {
        const filterNome = document.getElementById('filter-nome')?.value.toLowerCase() || '';
        const filterCpf = document.getElementById('filter-cpf')?.value || '';
        
        filteredData = rawData.filter(item => {
            const matchesName = item.nome?.toLowerCase().includes(filterNome);
            const matchesCpf = item.cpf?.includes(filterCpf);
            return matchesName && matchesCpf;
        });
        renderClientesTable(filteredData);

    } else if (entity === 'veiculos') {
        const filterModelo = document.getElementById('filter-modelo')?.value.toLowerCase() || '';
        const filterPlaca = document.getElementById('filter-placa')?.value.toUpperCase() || '';
        
        filteredData = rawData.filter(item => {
            const matchesModelo = item.modelo?.toLowerCase().includes(filterModelo);
            const matchesPlaca = item.placa?.toUpperCase().includes(filterPlaca);
            return matchesModelo && matchesPlaca;
        });
        renderVeiculosTable(filteredData);
    
    // ➡️ NOVO FILTRO PARA FUNCIONÁRIOS (Filtrar por nome/CPF)
    } else if (entity === 'funcionarios') {
        const filterAluguel = document.getElementById('filter-aluguel')?.value.toLowerCase() || '';
        
        filteredData = rawData.filter(item => {
            const matchesName = item.nome?.toLowerCase().includes(filterAluguel);
            const matchesCpf = item.cpf?.includes(filterAluguel);
            // Assumindo que a API retorna 'nome' e 'cpf'
            return matchesName || matchesCpf; 
        });
        renderFuncionariosTable(filteredData); 

    // ➡️ NOVO FILTRO PARA FABRICANTES (Filtrar por nome)
    } else if (entity === 'fabricantes') {
        const filterModelo = document.getElementById('filter-modelo')?.value.toLowerCase() || '';
        
        filteredData = rawData.filter(item => {
            // Assumindo que o filtro de 'modelo' é na verdade um filtro de nome do fabricante
            return item.nome?.toLowerCase().includes(filterModelo);
        });
        renderFabricantesTable(filteredData);
    
    // ➡️ NOVO FILTRO PARA ALUGUÉIS (Filtrar por nome/placa)
    } else if (entity === 'alugueis') {
        const filterModelo = document.getElementById('filter-modelo')?.value.toLowerCase() || '';
        const filterPlaca = document.getElementById('filter-placa')?.value.toUpperCase() || '';
        
        filteredData = rawData.filter(item => {
            // Você precisará garantir que a API traga o nome do veículo (item.veiculoNome) e a placa (item.veiculoPlaca)
            const matchesVeiculo = item.veiculoNome?.toLowerCase().includes(filterModelo); 
            const matchesPlaca = item.veiculoPlaca?.toUpperCase().includes(filterPlaca);
            return matchesVeiculo && matchesPlaca;
        });
        renderAlugueisTable(filteredData);
    }
    
    const loadingMsgEl = document.getElementById(`${entity}-loading-message`);
    if (loadingMsgEl) loadingMsgEl.textContent = `${filteredData.length} ${entity} encontrados.`;
}

// --- FUNÇÕES DE RENDERIZAÇÃO EXISTENTES ---

/**
 * @param {Array<object>} data 
 */
function renderClientesTable(data) {
    const tableBodyEl = document.getElementById('clientes-table-body');
    if (!tableBodyEl) return;

    if (data.length === 0) {
        tableBodyEl.innerHTML = `<tr><td colspan="5" class="text-center p-3">Nenhum cliente encontrado.</td></tr>`;
        return;
    }

    tableBodyEl.innerHTML = data.map(cliente => `
        <tr data-id="${cliente.id}">
            <td>${cliente.id}</td>
            <td>${cliente.nome}</td>
            <td>${cliente.cpf}</td>
            <td>${cliente.email}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-primary-custom me-2" onclick="editEntity('clientes', ${cliente.id})">
                    <i class="bi bi-pencil"></i> Editar
                </button>
                <button class="btn btn-sm btn-danger-custom" onclick="deleteEntity('clientes', ${cliente.id}, '${cliente.nome}')">
                    <i class="bi bi-trash"></i> Excluir
                </button>
            </td>
        </tr>
    `).join('');
}

/**
 * @param {Array<object>} data 
 */
function renderVeiculosTable(data) {
    const tableBodyEl = document.getElementById('veiculos-table-body');
    if (!tableBodyEl) return;

    if (data.length === 0) {
        tableBodyEl.innerHTML = `<tr><td colspan="6" class="text-center p-3">Nenhum veículo encontrado.</td></tr>`;
        return;
    }

    tableBodyEl.innerHTML = data.map(v => `
        <tr data-id="${v.id}">
            <td>${v.id}</td>
            <td>${v.modelo}</td>
            <td>${v.ano}</td>
            <td class="text-primary-dark">${v.placa}</td>
            <td>${v.quilometragem.toFixed(0)} km</td>
            <td>${v.fabricante ? v.fabricante.nome : 'N/A'}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-primary-custom me-2" onclick="editEntity('veiculos', ${v.id})">
                    <i class="bi bi-pencil"></i> Editar
                </button>
                <button class="btn btn-sm btn-danger-custom" onclick="deleteEntity('veiculos', ${v.id}, '${v.modelo}')">
                    <i class="bi bi-trash"></i> Excluir
                </button>
            </td>
        </tr>
    `).join('');
}

// --- NOVAS FUNÇÕES DE RENDERIZAÇÃO ---

/**
 * @param {Array<object>} data 
 */
function renderFuncionariosTable(data) {
    const tableBodyEl = document.getElementById('funcionarios-table-body');
    if (!tableBodyEl) return;

    if (data.length === 0) {
        tableBodyEl.innerHTML = `<tr><td colspan="6" class="text-center p-3">Nenhum funcionário encontrado.</td></tr>`;
        return;
    }

    tableBodyEl.innerHTML = data.map(func => `
        <tr data-id="${func.id}">
            <td>${func.id}</td>
            <td>${func.nome}</td>
            <td>${func.cpf}</td>
            <td>${func.cargo || 'N/A'}</td>
            <td>${func.email}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-primary-custom me-2" onclick="editEntity('funcionarios', ${func.id})">
                    <i class="bi bi-pencil"></i> Editar
                </button>
                <button class="btn btn-sm btn-danger-custom" onclick="deleteEntity('funcionarios', ${func.id}, '${func.nome}')">
                    <i class="bi bi-trash"></i> Excluir
                </button>
            </td>
        </tr>
    `).join('');
}

/**
 * @param {Array<object>} data 
 */
function renderFabricantesTable(data) {
    const tableBodyEl = document.getElementById('fabricantes-table-body');
    if (!tableBodyEl) return;

    if (data.length === 0) {
        tableBodyEl.innerHTML = `<tr><td colspan="3" class="text-center p-3">Nenhum fabricante encontrado.</td></tr>`;
        return;
    }

    tableBodyEl.innerHTML = data.map(fab => `
        <tr data-id="${fab.id}">
            <td>${fab.id}</td>
            <td>${fab.nome}</td>
            <td>${fab.veiculos ? fab.veiculos.length : 0} veículos</td> 
            <td class="text-end">
                <button class="btn btn-sm btn-primary-custom me-2" onclick="editEntity('fabricantes', ${fab.id})">
                    <i class="bi bi-pencil"></i> Editar
                </button>
                <button class="btn btn-sm btn-danger-custom" onclick="deleteEntity('fabricantes', ${fab.id}, '${fab.nome}')">
                    <i class="bi bi-trash"></i> Excluir
                </button>
            </td>
        </tr>
    `).join('');
}

/**
 * @param {Array<object>} data 
 */
function renderAlugueisTable(data) {
    const tableBodyEl = document.getElementById('alugueis-table-body');
    if (!tableBodyEl) return;

    if (data.length === 0) {
        tableBodyEl.innerHTML = `<tr><td colspan="12" class="text-center p-3">Nenhum aluguel encontrado.</td></tr>`;
        return;
    }

    tableBodyEl.innerHTML = data.map(aluguel => {
        // Formatação de Datas
        const dataInicio = new Date(aluguel.dataInicio).toLocaleDateString();
        const dataFim = new Date(aluguel.dataFim).toLocaleDateString();
        const dataDevolucao = aluguel.dataDevolucao ? new Date(aluguel.dataDevolucao).toLocaleDateString() : 'Pendente';
        
        // Determina se o aluguel está ativo ou finalizado
        const statusClass = aluguel.dataDevolucao ? 'text-success' : 'text-danger fw-bold';
        
        return `
            <tr data-id="${aluguel.id}">
                <td>${aluguel.id}</td>
                <td>${aluguel.funcionario.nome}</td>
                <td>${aluguel.veiculo.modelo} (${aluguel.veiculo.placa})</td>
                <td>${aluguel.cliente.nome}</td>
                <td>${dataInicio}</td>
                <td>${dataFim}</td>
                <td class="${statusClass}">${dataDevolucao}</td>
                <td>${aluguel.kmInicial.toFixed(0)}</td>
                <td>${aluguel.kmFinal ? aluguel.kmFinal.toFixed(0) : '-'}</td>
                <td>R$ ${aluguel.valorDiaria.toFixed(2)}</td>
                <td>R$ ${aluguel.valorTotal ? aluguel.valorTotal.toFixed(2) : '-'}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-info me-2" onclick="showForm('alugueis', ${aluguel.id})">
                        <i class="bi bi-eye"></i> Detalhes
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// --- FUNÇÕES DE CRUD/AÇÃO (Existentes) ---

async function handleLogin(event) {
    event.preventDefault();
    const messageEl = document.getElementById('login-message');
    messageEl.className = 'mt-3 text-center small text-secondary';
    messageEl.textContent = 'Autenticando...';

    await new Promise(resolve => setTimeout(resolve, 800)); 

    messageEl.textContent = 'Login bem-sucedido!';
    messageEl.classList.add('text-success');
    setTimeout(() => showView('clientes'), 500);
}

async function handleCrudSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const entity = form.dataset.entity;
    const formMessage = document.getElementById('form-message');
    const submitBtn = document.getElementById(`${entity}-submit-btn`);

    submitBtn.disabled = true;
    formMessage.classList.remove('d-block', 'alert-danger', 'alert-success-custom');
    formMessage.classList.add('d-block', 'alert-info');
    formMessage.textContent = 'Processando...';

    const formData = new FormData(form);
    const data = {};
    
    for (let [key, value] of formData.entries()) {
        if (key === 'Id' && (value === '' || value === '0')) continue; 
        
        // Lógica de conversão de tipos (muito boa)
        if (key.includes('Id') || key === 'Ano' || key === 'KmInicial' || key === 'KmFinal') {
            data[key] = parseInt(value, 10) || 0; // Garante que seja número
        } else if (key === 'Quilometragem' || key === 'ValorDiaria' || key === 'ValorTotal') {
            data[key] = parseFloat(value) || 0.0;
        } else {
            data[key] = value;
        }
    }
    
    const method = isEditing ? 'PUT' : 'POST';
    const id = isEditing ? data.Id : '';
    const url = isEditing ? `${API_BASE_URL}/${entity}/${id}` : `${API_BASE_URL}/${entity}`;

    try {
        await apiFetch(url, { method: method, body: JSON.stringify(data) });

        formMessage.classList.remove('alert-info');
        formMessage.classList.add('alert-success-custom');
        formMessage.textContent = `${entity.toUpperCase()} ${isEditing ? 'atualizado' : 'cadastrado'} com sucesso!`;
        
        setTimeout(() => showView(entity), 1000); 

    } catch (error) {
        formMessage.classList.remove('alert-info');
        formMessage.classList.add('alert-danger');
        formMessage.textContent = `Erro: ${error.message}`;
    } finally {
        submitBtn.disabled = false;
    }
}

function editEntity(entity, id) {
    const data = allEntitiesData[entity].find(item => item.id === id);
    if (data) {
        // NOTA: Se o formulário para 'veiculos', 'funcionarios', etc. não existe, ele chamará showForm
        // que por sua vez mostrará um alerta de "Formulário não implementado."
        showForm(entity, data);
    } else {
        showAlert(entity, `Dados do item ID ${id} não encontrados no cache.`, 'warning');
    }
}

async function deleteEntity(entity, id, name) {
    if (!confirm(`Tem certeza que deseja excluir ${entity} ${name} (ID: ${id})?`)) {
        return;
    }

    try {
        await apiFetch(`${API_BASE_URL}/${entity}/${id}`, { method: 'DELETE' });
        showAlert(entity, `${entity.toUpperCase()} ${name} excluído com sucesso.`, 'success');
        fetchAndRenderData(entity); 
    } catch (error) {
        showAlert(entity, `Falha ao excluir ${entity}: ${error.message}`, 'danger');
    }
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    showView('login');
});