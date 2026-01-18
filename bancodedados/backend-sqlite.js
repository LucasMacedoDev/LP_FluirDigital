/**
 * BACKEND COM SQLITE INTEGRADO
 * 
 * Backend completo para captura de leads com SQLite
 * 
 * Instalação:
 * npm install express cors dotenv sqlite3
 * 
 * Uso:
 * node backend-sqlite.js
 */

const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// ============================================
// CONFIGURAÇÃO DO BANCO DE DADOS
// ============================================

const dbPath = path.join(__dirname, 'leads.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Erro ao conectar ao banco de dados:', err.message);
        process.exit(1);
    }
    console.log('✓ Conectado ao banco de dados SQLite:', dbPath);
});

// Executar em modo serializado
db.serialize(() => {
    // Criar tabela de leads
    db.run(`
        CREATE TABLE IF NOT EXISTS leads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            whatsapp TEXT NOT NULL,
            businessType TEXT NOT NULL,
            email TEXT,
            source TEXT DEFAULT 'landing_page',
            status TEXT DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'converted', 'rejected')),
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('❌ Erro ao criar tabela:', err.message);
        } else {
            console.log('✓ Tabela de leads criada/verificada');
        }
    });

    // Criar índices
    db.run(`CREATE INDEX IF NOT EXISTS idx_status ON leads(status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_createdAt ON leads(createdAt)`);
});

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

        // Inserir no banco de dados
        const sql = `
            INSERT INTO leads (name, whatsapp, businessType, email, source, status)
            VALUES (?, ?, ?, ?, 'landing_page', 'new')
        `;

        db.run(sql, [name.trim(), whatsapp.trim(), businessType.trim(), email ? email.trim() : null], function(err) {
            if (err) {
                console.error('❌ Erro ao inserir lead:', err.message);
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao capturar lead. Tente novamente.'
                });
            }

            const newLead = {
                id: this.lastID,
                name: name.trim(),
                whatsapp: whatsapp.trim(),
                businessType: businessType.trim(),
                email: email ? email.trim() : null,
                source: 'landing_page',
                status: 'new',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            console.log(`✓ Novo lead capturado: ${newLead.name} (${newLead.whatsapp})`);

            res.status(201).json({
                success: true,
                message: 'Lead capturado com sucesso! Entraremos em contato em breve.',
                lead: newLead
            });
        });

    } catch (error) {
        console.error('❌ Erro:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao capturar lead. Tente novamente.'
        });
    }
});

/**
 * GET /api/leads
 * Listar todos os leads
 */
app.get('/api/leads', (req, res) => {
    const sql = `
        SELECT * FROM leads
        ORDER BY createdAt DESC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('❌ Erro ao buscar leads:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar leads'
            });
        }

        res.json({
            total: rows.length,
            leads: rows
        });
    });
});

/**
 * GET /api/leads/:id
 * Obter um lead específico
 */
app.get('/api/leads/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'SELECT * FROM leads WHERE id = ?';

    db.get(sql, [id], (err, row) => {
        if (err) {
            console.error('❌ Erro ao buscar lead:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar lead'
            });
        }

        if (!row) {
            return res.status(404).json({
                success: false,
                message: 'Lead não encontrado'
            });
        }

        res.json(row);
    });
});

/**
 * PUT /api/leads/:id
 * Atualizar status do lead
 */
app.put('/api/leads/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['new', 'contacted', 'converted', 'rejected'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status inválido'
        });
    }

    const sql = `
        UPDATE leads
        SET status = ?, updatedAt = CURRENT_TIMESTAMP
        WHERE id = ?
    `;

    db.run(sql, [status, id], function(err) {
        if (err) {
            console.error('❌ Erro ao atualizar lead:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Erro ao atualizar lead'
            });
        }

        if (this.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Lead não encontrado'
            });
        }

        console.log(`✓ Lead atualizado: ID ${id} - Status: ${status}`);

        // Buscar o lead atualizado
        db.get('SELECT * FROM leads WHERE id = ?', [id], (err, row) => {
            res.json({
                success: true,
                message: 'Lead atualizado com sucesso',
                lead: row
            });
        });
    });
});

/**
 * DELETE /api/leads/:id
 * Deletar um lead
 */
app.delete('/api/leads/:id', (req, res) => {
    const { id } = req.params;

    // Primeiro, buscar o lead para retornar
    db.get('SELECT * FROM leads WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error('❌ Erro ao buscar lead:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Erro ao deletar lead'
            });
        }

        if (!row) {
            return res.status(404).json({
                success: false,
                message: 'Lead não encontrado'
            });
        }

        // Deletar o lead
        db.run('DELETE FROM leads WHERE id = ?', [id], function(err) {
            if (err) {
                console.error('❌ Erro ao deletar lead:', err.message);
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao deletar lead'
                });
            }

            console.log(`✓ Lead deletado: ${row.name}`);

            res.json({
                success: true,
                message: 'Lead deletado com sucesso',
                lead: row
            });
        });
    });
});

/**
 * GET /api/stats
 * Estatísticas dos leads
 */
app.get('/api/stats', (req, res) => {
    const sql = `
        SELECT
            COUNT(*) as total,
            SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new,
            SUM(CASE WHEN status = 'contacted' THEN 1 ELSE 0 END) as contacted,
            SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) as converted,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected
        FROM leads
    `;

    db.get(sql, [], (err, row) => {
        if (err) {
            console.error('❌ Erro ao buscar estatísticas:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar estatísticas'
            });
        }

        const conversionRate = row.total > 0 
            ? ((row.converted / row.total) * 100).toFixed(2) + '%'
            : '0%';

        res.json({
            total: row.total || 0,
            new: row.new || 0,
            contacted: row.contacted || 0,
            converted: row.converted || 0,
            rejected: row.rejected || 0,
            conversionRate
        });
    });
});

/**
 * GET /api/leads/search/:query
 * Buscar leads por nome ou WhatsApp
 */
app.get('/api/search/:query', (req, res) => {
    const { query } = req.params;
    const searchTerm = `%${query}%`;

    const sql = `
        SELECT * FROM leads
        WHERE name LIKE ? OR whatsapp LIKE ?
        ORDER BY createdAt DESC
    `;

    db.all(sql, [searchTerm, searchTerm], (err, rows) => {
        if (err) {
            console.error('❌ Erro ao buscar leads:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar leads'
            });
        }

        res.json({
            total: rows.length,
            leads: rows
        });
    });
});

/**
 * GET /api/leads/by-status/:status
 * Listar leads por status
 */
app.get('/api/status/:status', (req, res) => {
    const { status } = req.params;

    const validStatuses = ['new', 'contacted', 'converted', 'rejected'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status inválido'
        });
    }

    const sql = `
        SELECT * FROM leads
        WHERE status = ?
        ORDER BY createdAt DESC
    `;

    db.all(sql, [status], (err, rows) => {
        if (err) {
            console.error('❌ Erro ao buscar leads:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar leads'
            });
        }

        res.json({
            total: rows.length,
            status,
            leads: rows
        });
    });
});

/**
 * GET /api/health
 * Verificar saúde do servidor
 */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        database: 'sqlite3',
        databasePath: dbPath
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
║   Fluir Digital - Backend SQLite       ║
║   Rodando em http://localhost:${PORT}   ║
╚════════════════════════════════════════╝

📊 Banco de Dados: ${dbPath}

Endpoints disponíveis:

POST   /api/leads              - Criar novo lead
GET    /api/leads              - Listar todos os leads
GET    /api/leads/:id          - Obter lead específico
PUT    /api/leads/:id          - Atualizar status do lead
DELETE /api/leads/:id          - Deletar lead
GET    /api/stats              - Estatísticas dos leads
GET    /api/search/:query      - Buscar leads
GET    /api/status/:status     - Listar por status
GET    /api/health             - Verificar saúde do servidor

Exemplos de uso:

1. Criar lead:
   curl -X POST http://localhost:3000/api/leads \\
     -H "Content-Type: application/json" \\
     -d '{
       "name": "João Silva",
       "whatsapp": "11999999999",
       "businessType": "ecommerce",
       "email": "joao@example.com"
     }'

2. Listar todos os leads:
   curl http://localhost:3000/api/leads

3. Buscar leads:
   curl http://localhost:3000/api/search/João

4. Estatísticas:
   curl http://localhost:3000/api/stats

5. Atualizar status:
   curl -X PUT http://localhost:3000/api/leads/1 \\
     -H "Content-Type: application/json" \\
     -d '{"status": "contacted"}'

6. Listar por status:
   curl http://localhost:3000/api/status/new

Pressione CTRL+C para encerrar o servidor
    `);
});

// ============================================
// TRATAMENTO DE SINAIS
// ============================================

process.on('SIGINT', () => {
    console.log('\n\n✓ Fechando banco de dados e encerrando servidor...');
    db.close((err) => {
        if (err) {
            console.error('❌ Erro ao fechar banco de dados:', err.message);
        } else {
            console.log('✓ Banco de dados fechado');
        }
        process.exit(0);
    });
});
