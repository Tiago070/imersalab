const ambientesApiCache = [];
const categoriasApiCache = [];
let ambientesApiLoaded = false;

async function carregarAmbientesApi() {
    if (ambientesApiLoaded) {
        return;
    }

    try {
        const response = await fetch('/api/ambientes');
        if (!response.ok) {
            throw new Error('Falha ao carregar ambientes da API');
        }

        const result = await response.json();
        if (result.status !== 'success' || !Array.isArray(result.data)) {
            throw new Error('Formato de dados inválido da API');
        }

        ambientesApiCache.length = 0;
        result.data.forEach(ambiente => {
            const categoriaNome = ambiente.categoria && ambiente.categoria.nome ? ambiente.categoria.nome : ambiente.categoria;
            ambientesApiCache.push({
                ...ambiente,
                categoria: categoriaNome,
            });
        });

        categoriasApiCache.length = 0;
        [...new Set(ambientesApiCache.map(ambiente => ambiente.categoria))].forEach(categoria => categoriasApiCache.push(categoria));
        ambientesApiLoaded = true;
    } catch (error) {
        console.error('Erro ao carregar ambientes da API:', error);
        ambientesApiLoaded = true;
    }
}

function obterAmbientesDisponiveis() {
    return ambientesApiCache;
}

function obterCategorias() {
    return categoriasApiCache;
}

function normalizeId(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function obterAmbientePorId(id) {
    if (!id) {
        return null;
    }

    const normalizedId = normalizeId(id);

    let ambiente = ambientesApiCache.find(ambiente => normalizeId(ambiente.id) === normalizedId);
    if (ambiente) {
        return ambiente;
    }

    // fallback para IDs comuns com ou sem prefixo institucional
    const aliases = [
        normalizedId,
        normalizedId.replace(/^if-goiano-/, ''),
        `if-goiano-${normalizedId}`,
        normalizedId.replace(/^campus-/, ''),
        `campus-${normalizedId}`,
    ].filter(Boolean);

    for (const alias of aliases) {
        ambiente = ambientesApiCache.find(ambiente => normalizeId(ambiente.id) === alias);
        if (ambiente) {
            return ambiente;
        }
    }

    return null;
}
