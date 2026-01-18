/**
 * TESTE DA API
 * 
 * Script para testar todos os endpoints da API
 * 
 * Uso:
 * node test-api.js
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';

// Cores para console
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

// ============================================
// FUNÇÕES DE TESTE
// ============================================

function makeRequest(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const url = new URL(path, BASE_URL);
        const options = {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname + url.search,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    const response = JSON.parse(body);
                    resolve({ status: res.statusCode, data: response });
                } catch (e) {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });

        req.on('error', reject);

        if (data) {
            req.write(JSON.stringify(data));
        }

        req.end();
    });
}

function log(title, message, type = 'info') {
    const color = type === 'success' ? colors.green : type === 'error' ? colors.red : type === 'warning' ? colors.yellow : colors.blue;
    console.log(`${color}${title}${colors.reset} ${message}`);
}

async function runTests() {
    console.log(`
╔════════════════════════════════════════╗
║   Teste da API - Fluir Digital         ║
║   SQLite Backend                       ║
╚════════════════════════════════════════╝
`);

    let testsPassed = 0;
    let testsFailed = 0;
    let leadId = null;

    try {
        // 1. Health Check
        console.log(`\n${colors.cyan}1. Verificando saúde do servidor...${colors.reset}`);
        try {
            const health = await makeRequest('GET', '/api/health');
            if (health.status === 200) {
                log('✓', 'Servidor está online', 'success');
                testsPassed++;
            } else {
                log('✗', `Status: ${health.status}`, 'error');
                testsFailed++;
            }
        } catch (e) {
            log('✗', 'Servidor não está respondendo. Inicie com: node backend-sqlite.js', 'error');
            testsFailed++;
            return;
        }

        // 2. Criar Lead
        console.log(`\n${colors.cyan}2. Criando novo lead...${colors.reset}`);
        const leadData = {
            name: 'Teste Silva',
            whatsapp: '11999999999',
            businessType: 'ecommerce',
            email: 'teste@example.com'
        };

        const createResponse = await makeRequest('POST', '/api/leads', leadData);
        if (createResponse.status === 201 && createResponse.data.success) {
            leadId = createResponse.data.lead.id;
            log('✓', `Lead criado com ID: ${leadId}`, 'success');
            testsPassed++;
        } else {
            log('✗', `Erro ao criar lead: ${createResponse.data.message}`, 'error');
            testsFailed++;
        }

        // 3. Listar Leads
        console.log(`\n${colors.cyan}3. Listando todos os leads...${colors.reset}`);
        const listResponse = await makeRequest('GET', '/api/leads');
        if (listResponse.status === 200 && Array.isArray(listResponse.data.leads)) {
            log('✓', `Total de leads: ${listResponse.data.total}`, 'success');
            testsPassed++;
        } else {
            log('✗', 'Erro ao listar leads', 'error');
            testsFailed++;
        }

        // 4. Obter Lead Específico
        if (leadId) {
            console.log(`\n${colors.cyan}4. Obtendo lead específico...${colors.reset}`);
            const getResponse = await makeRequest('GET', `/api/leads/${leadId}`);
            if (getResponse.status === 200 && getResponse.data.id === leadId) {
                log('✓', `Lead encontrado: ${getResponse.data.name}`, 'success');
                testsPassed++;
            } else {
                log('✗', 'Erro ao obter lead', 'error');
                testsFailed++;
            }
        }

        // 5. Atualizar Status
        if (leadId) {
            console.log(`\n${colors.cyan}5. Atualizando status do lead...${colors.reset}`);
            const updateResponse = await makeRequest('PUT', `/api/leads/${leadId}`, { status: 'contacted' });
            if (updateResponse.status === 200 && updateResponse.data.success) {
                log('✓', `Status atualizado para: ${updateResponse.data.lead.status}`, 'success');
                testsPassed++;
            } else {
                log('✗', 'Erro ao atualizar status', 'error');
                testsFailed++;
            }
        }

        // 6. Buscar Leads
        console.log(`\n${colors.cyan}6. Buscando leads...${colors.reset}`);
        const searchResponse = await makeRequest('GET', '/api/search/Teste');
        if (searchResponse.status === 200 && Array.isArray(searchResponse.data.leads)) {
            log('✓', `Leads encontrados: ${searchResponse.data.total}`, 'success');
            testsPassed++;
        } else {
            log('✗', 'Erro ao buscar leads', 'error');
            testsFailed++;
        }

        // 7. Listar por Status
        console.log(`\n${colors.cyan}7. Listando leads por status...${colors.reset}`);
        const statusResponse = await makeRequest('GET', '/api/status/contacted');
        if (statusResponse.status === 200 && Array.isArray(statusResponse.data.leads)) {
            log('✓', `Leads com status 'contacted': ${statusResponse.data.total}`, 'success');
            testsPassed++;
        } else {
            log('✗', 'Erro ao listar por status', 'error');
            testsFailed++;
        }

        // 8. Estatísticas
        console.log(`\n${colors.cyan}8. Obtendo estatísticas...${colors.reset}`);
        const statsResponse = await makeRequest('GET', '/api/stats');
        if (statsResponse.status === 200 && statsResponse.data.total !== undefined) {
            log('✓', `Total: ${statsResponse.data.total} | Conversão: ${statsResponse.data.conversionRate}`, 'success');
            testsPassed++;
        } else {
            log('✗', 'Erro ao obter estatísticas', 'error');
            testsFailed++;
        }

        // 9. Validação de Input
        console.log(`\n${colors.cyan}9. Testando validação de input...${colors.reset}`);
        const invalidResponse = await makeRequest('POST', '/api/leads', {
            name: 'A', // Muito curto
            whatsapp: '123', // Inválido
            businessType: 'test'
        });
        if (invalidResponse.status === 400 && !invalidResponse.data.success) {
            log('✓', 'Validação funcionando corretamente', 'success');
            testsPassed++;
        } else {
            log('✗', 'Validação não está funcionando', 'error');
            testsFailed++;
        }

        // 10. Deletar Lead
        if (leadId) {
            console.log(`\n${colors.cyan}10. Deletando lead...${colors.reset}`);
            const deleteResponse = await makeRequest('DELETE', `/api/leads/${leadId}`);
            if (deleteResponse.status === 200 && deleteResponse.data.success) {
                log('✓', `Lead deletado: ${deleteResponse.data.lead.name}`, 'success');
                testsPassed++;
            } else {
                log('✗', 'Erro ao deletar lead', 'error');
                testsFailed++;
            }
        }

        // Resumo
        console.log(`
╔════════════════════════════════════════╗
║   Resumo dos Testes                    ║
╚════════════════════════════════════════╝
${colors.green}✓ Testes Passaram: ${testsPassed}${colors.reset}
${colors.red}✗ Testes Falharam: ${testsFailed}${colors.reset}
${colors.blue}Total: ${testsPassed + testsFailed}${colors.reset}
`);

        if (testsFailed === 0) {
            log('🎉', 'Todos os testes passaram!', 'success');
        } else {
            log('⚠️ ', 'Alguns testes falharam. Verifique os erros acima.', 'warning');
        }

    } catch (error) {
        log('❌ Erro:', error.message, 'error');
    }
}

// Executar testes
runTests().catch(console.error);
