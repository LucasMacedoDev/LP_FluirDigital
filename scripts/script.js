// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Scroll para o formulário
 */
function scrollToForm() {
    const formulario = document.getElementById('formulario');
    if (formulario) {
        formulario.scrollIntoView({ behavior: 'smooth' });
    }
}

/**
 * Validar email
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validar WhatsApp
 */
function isValidWhatsApp(whatsapp) {
    const cleanWhatsApp = whatsapp.replace(/\D/g, '');
    return cleanWhatsApp.length >= 10 && cleanWhatsApp.length <= 15;
}

/**
 * Formatar WhatsApp
 */
function formatWhatsApp(value) {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 2) return cleaned;
    if (cleaned.length <= 7) return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2)}`;
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7, 11)}`;
}

// ============================================
// FORM HANDLING
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    const leadForm = document.getElementById('leadForm');
    const whatsappInput = document.getElementById('whatsapp');
    const successMessage = document.getElementById('successMessage');

    // Formatar WhatsApp em tempo real
    if (whatsappInput) {
        whatsappInput.addEventListener('input', function(e) {
            e.target.value = formatWhatsApp(e.target.value);
        });
    }

    // Envio do formulário
    if (leadForm) {
        leadForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            // Validação
            const name = document.getElementById('name').value.trim();
            const whatsapp = document.getElementById('whatsapp').value.trim();
            const businessType = document.getElementById('businessType').value;
            const email = document.getElementById('email').value.trim();

            // Validar campos obrigatórios
            if (!name || name.length < 2) {
                showError('Nome deve ter pelo menos 2 caracteres');
                return;
            }

            if (!whatsapp || !isValidWhatsApp(whatsapp)) {
                showError('WhatsApp inválido. Use o formato (XX) XXXXX-XXXX');
                return;
            }

            if (!businessType) {
                showError('Selecione um tipo de negócio');
                return;
            }

            if (email && !isValidEmail(email)) {
                showError('Email inválido');
                return;
            }

            // Enviar dados
            await submitLead({
                name,
                whatsapp,
                businessType,
                email: email || null
            });
        });
    }

    // Intersection Observer para animações ao scroll
    setupScrollAnimations();
});

/**
 * Enviar lead para o servidor
 */
async function submitLead(data) {
    const submitButton = document.querySelector('.lead-form button[type="submit"]');
    const originalText = submitButton.textContent;

    try {
        submitButton.disabled = true;
        submitButton.textContent = 'Enviando...';

        // Simular envio (em produção, conectar a um backend real)
        const response = await fetch('/api/leads', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        }).catch(() => {
            // Se não houver backend, simular sucesso
            return new Promise(resolve => {
                setTimeout(() => {
                    resolve({
                        ok: true,
                        json: () => Promise.resolve({ success: true })
                    });
                }, 1000);
            });
        });

        const result = await response.json();

        if (result.success || response.ok) {
            // Sucesso
            document.getElementById('leadForm').style.display = 'none';
            document.getElementById('successMessage').style.display = 'block';

            // Resetar formulário após 3 segundos
            setTimeout(() => {
                document.getElementById('leadForm').reset();
                document.getElementById('leadForm').style.display = 'flex';
                document.getElementById('successMessage').style.display = 'none';
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }, 3000);
        } else {
            showError(result.message || 'Erro ao enviar formulário');
            submitButton.disabled = false;
            submitButton.textContent = originalText;
        }
    } catch (error) {
        console.error('Erro:', error);
        showError('Erro ao enviar formulário. Tente novamente.');
        submitButton.disabled = false;
        submitButton.textContent = originalText;
    }
}

/**
 * Mostrar mensagem de erro
 */
function showError(message) {
    // Criar elemento de notificação
    const notification = document.createElement('div');
    notification.className = 'notification error';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 1rem;
        right: 1rem;
        background: #EF4444;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        animation: slideInRight 0.3s ease-out;
    `;

    document.body.appendChild(notification);

    // Remover após 4 segundos
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

/**
 * Mostrar mensagem de sucesso
 */
function showSuccess(message) {
    const notification = document.createElement('div');
    notification.className = 'notification success';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 1rem;
        right: 1rem;
        background: #10B981;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        animation: slideInRight 0.3s ease-out;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

// ============================================
// SCROLL ANIMATIONS
// ============================================

/**
 * Setup Intersection Observer para animações ao scroll
 */
function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observar cards
    document.querySelectorAll('.problem-card, .servico-card, .diferencial-card, .testimonial-card').forEach(el => {
        observer.observe(el);
    });
}

// ============================================
// SMOOTH SCROLL PARA LINKS
// ============================================

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href === '#') return;

        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// ============================================
// NAVBAR STICKY EFFECT
// ============================================

window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
    } else {
        navbar.style.boxShadow = 'none';
    }
});

// ============================================
// ADICIONAR ESTILOS DINÂMICOS
// ============================================

const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(30px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }

    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(30px);
        }
    }

    @media (max-width: 768px) {
        .nav-links {
            display: none;
        }
    }
`;
document.head.appendChild(style);

// ============================================
// ANALYTICS (Opcional)
// ============================================

/**
 * Rastrear eventos de clique em CTAs
 */
document.querySelectorAll('.cta-button').forEach(button => {
    button.addEventListener('click', function() {
        // Aqui você pode enviar dados para Google Analytics, Mixpanel, etc.
        console.log('CTA clicado:', this.textContent);
    });
});

/**
 * Rastrear visualização de seções
 */
const sectionObserver = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const sectionId = entry.target.id;
            if (sectionId) {
                console.log('Seção visualizada:', sectionId);
            }
        }
    });
}, { threshold: 0.5 });

document.querySelectorAll('section[id]').forEach(section => {
    sectionObserver.observe(section);
});
