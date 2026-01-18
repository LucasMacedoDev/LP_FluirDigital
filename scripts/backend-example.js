/**
 * EXEMPLO DE BACKEND PARA CAPTURA DE LEADS
 * 
 * Este é um exemplo de como criar um backend simples em Node.js/Express
 * para receber e armazenar os leads capturados pela landing page.
 * 
 * Instalação:
 * npm init -y
 * npm install express cors dotenv
 * 
 * Uso:
 * node backend-example.js
 * 
 * O servidor rodará em http://localhost:3000
 */

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Armazenamento em memória (em produção, usar banco de dados)
let leads = [];

// ============================================
// VALIDAÇÕES
// ============================================

function validateLead(data) {
    const errors = [];

    // Validar nome
    if (!data.name || data.name.trim().length < 2) {
        errors.push('Nome deve ter pelo menos 2 caracteres');
    }
    if (data.name && data.name.length > 255) {
        errors.push('Nome não pode ter mais de 255 caracteres');
    }

    // Validar WhatsApp
    const cleanWhatsApp = (data.whatsapp || '').replace(/\D/g, '');
    if (cleanWhatsApp.length < 10 || cleanWhatsApp.length > 15) {
        errors.push('WhatsApp inválido');
    }

    // Validar tipo de negócio
    if (!data.businessType || data.businessType.trim().length < 2) {
        errors.push('Tipo de negócio inválido');
    }

    // Validar email (se fornecido)
    if (data.email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
            errors.push('Email inválido');
        }
    }

    return errors;
}

// ============================================
// ROTAS
// ============================================

/**
 * POST /api/leads
 * Capturar novo lead
 */
app.post('/api/leads', (req, res) => {
    try {
        const { name, whatsapp, businessType, email } = req.body;

        // Validar dados
        const errors = validateLead({ name, whatsapp, businessType, email });
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: errors[0],
                errors
            });
        }

        // Criar novo lead
        const newLead = {
            id: Date.now(),
            name: name.trim(),
            whatsapp: whatsapp.trim(),
            businessType: businessType.trim(),
            email: email ? email.trim() : null,
            source: 'landing_page',
            status: 'new',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Armazenar lead
        leads.push(newLead);

        // Log
        console.log(`✓ Novo lead capturado: ${newLead.name} (${newLead.whatsapp})`);

        // Aqui você poderia:
        // 1. Enviar email de notificação
        // 2. Integrar com WhatsApp API
        // 3. Salvar em banco de dados
        // 4. Enviar para CRM

        res.status(201).json({
            success: true,
            message: 'Lead capturado com sucesso! Entraremos em contato em breve.',
            lead: newLead
        });

    } catch (error) {
        console.error('Erro ao capturar lead:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao capturar lead. Tente novamente.'
        });
    }
});

/**
 * GET /api/leads
 * Listar todos os leads (apenas para demonstração)
 */
app.get('/api/leads', (req, res) => {
    res.json({
        total: leads.length,
        leads
    });
});

/**
 * GET /api/leads/:id
 * Obter um lead específico
 */
app.get('/api/leads/:id', (req, res) => {
    const lead = leads.find(l => l.id === parseInt(req.params.id));
    if (!lead) {
        return res.status(404).json({
            success: false,
            message: 'Lead não encontrado'
        });
    }
    res.json(lead);
});

/**
 * PUT /api/leads/:id
 * Atualizar status do lead
 */
app.put('/api/leads/:id', (req, res) => {
    const lead = leads.find(l => l.id === parseInt(req.params.id));
    if (!lead) {
        return res.status(404).json({
            success: false,
            message: 'Lead não encontrado'
        });
    }

    const { status } = req.body;
    const validStatuses = ['new', 'contacted', 'converted', 'rejected'];

    if (!validStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status inválido'
        });
    }

    lead.status = status;
    lead.updatedAt = new Date().toISOString();

    console.log(`✓ Lead atualizado: ${lead.name} - Status: ${status}`);

    res.json({
        success: true,
        message: 'Lead atualizado com sucesso',
        lead
    });
});

/**
 * DELETE /api/leads/:id
 * Deletar um lead
 */
app.delete('/api/leads/:id', (req, res) => {
    const index = leads.findIndex(l => l.id === parseInt(req.params.id));
    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: 'Lead não encontrado'
        });
    }

    const deletedLead = leads.splice(index, 1)[0];
    console.log(`✓ Lead deletado: ${deletedLead.name}`);

    res.json({
        success: true,
        message: 'Lead deletado com sucesso',
        lead: deletedLead
    });
});

/**
 * GET /api/stats
 * Estatísticas dos leads
 */
app.get('/api/stats', (req, res) => {
    const stats = {
        total: leads.length,
        new: leads.filter(l => l.status === 'new').length,
        contacted: leads.filter(l => l.status === 'contacted').length,
        converted: leads.filter(l => l.status === 'converted').length,
        rejected: leads.filter(l => l.status === 'rejected').length,
        conversionRate: leads.length > 0 
            ? ((leads.filter(l => l.status === 'converted').length / leads.length) * 100).toFixed(2) + '%'
            : '0%'
    };

    res.json(stats);
});

/**
 * GET /api/health
 * Verificar saúde do servidor
 */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// ============================================
// TRATAMENTO DE ERROS
// ============================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Rota não encontrada'
    });
});

// ============================================
// INICIAR SERVIDOR
// ============================================

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║   Fluir Digital - Backend Server       ║
║   Rodando em http://localhost:${PORT}   ║
╚════════════════════════════════════════╝

Endpoints disponíveis:

POST   /api/leads           - Criar novo lead
GET    /api/leads           - Listar todos os leads
GET    /api/leads/:id       - Obter lead específico
PUT    /api/leads/:id       - Atualizar status do lead
DELETE /api/leads/:id       - Deletar lead
GET    /api/stats           - Estatísticas dos leads
GET    /api/health          - Verificar saúde do servidor

Exemplo de uso:

curl -X POST http://localhost:3000/api/leads \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "João Silva",
    "whatsapp": "11999999999",
    "businessType": "ecommerce",
    "email": "joao@example.com"
  }'
    `);
});

// ============================================
// TRATAMENTO DE SINAIS
// ============================================

process.on('SIGINT', () => {
    console.log('\n\n✓ Servidor encerrado');
    process.exit(0);
});

// ============================================
// EXEMPLO DE INTEGRAÇÃO COM BANCO DE DADOS
// ============================================

/*
// Para usar com MongoDB:

const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
    name: { type: String, required: true },
    whatsapp: { type: String, required: true },
    businessType: { type: String, required: true },
    email: String,
    source: { type: String, default: 'landing_page' },
    status: { type: String, enum: ['new', 'contacted', 'converted', 'rejected'], default: 'new' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const Lead = mongoose.model('Lead', leadSchema);

// Conectar ao MongoDB
mongoose.connect(process.env.MONGODB_URI);

// Usar no endpoint:
app.post('/api/leads', async (req, res) => {
    try {
        const lead = new Lead(req.body);
        await lead.save();
        res.status(201).json({ success: true, lead });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
*/
