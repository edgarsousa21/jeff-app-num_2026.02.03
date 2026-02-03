/* ============================================================
   APP.JS - MOTOR DA APLICAÇÃO (VERSÃO FINAL INTEGRAL)
   Conectado 100% ao dados.js - Sem resumos.
   ============================================================ */

/**
 * 0. UTILITÁRIOS DE SEGURANÇA E FORMATAÇÃO
 */
const Utils = {
    escapeHTML: (str) => {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, tag => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[tag]));
    },
    formatDateBR: (isoDate) => {
        if (!isoDate) return '';
        const [ano, mes, dia] = isoDate.split('-');
        return `${dia}/${mes}/${ano}`;
    },
    // Lei da Humanização de Dados
    formatYearRange: (inicio, fim) => {
        let start = inicio;
        // Limpeza de possíveis sufixos de sistema (ex: 9198 -> 1998)
        if (typeof start === 'string' && start.startsWith('9') && start.length === 4) {
            start = start.substring(1); 
        }
        
        // Tratamento do infinito
        if (fim === 9999 || fim === "..." || fim === Infinity || fim === '9999') {
            return `A partir de ${start} (Para a vida toda)`;
        }

        let end = fim;
        if (typeof end === 'string' && end.startsWith('9') && end.length === 4) {
            end = end.substring(1);
        }

        return `De ${start} a ${end}`;
    },
    getSaudacao: () => {
        const hora = new Date().getHours();
        return hora < 12 ? "Bom dia" : (hora < 18 ? "Boa tarde" : "Boa noite");
    }
};

/**
 * 1. ESTADO GLOBAL (STATE)
 */
const AppState = {
    user: { 
        nome: null, 
        dataNascimento: null, 
        ciclos: null 
    },
    runtime: {
        viewAtual: 'welcome',
        contextoDetalhe: null, 
        tabAtiva: 0,
        tabDashboard: 'previsoes', 
        dadosAmor: null,
        dadosCasa: { numero: null, letra: null, resultado: null, harmonizacao: null },
        horaAtiva: null,
        tabHoras: 'iguais'
    }
};

function updateState(updates) {
    if(updates.user) Object.assign(AppState.user, updates.user);
    if(updates.runtime) Object.assign(AppState.runtime, updates.runtime);
    renderApp();
}

/**
 * 2. NAVEGAÇÃO E ROTEAMENTO
 */
function navigateTo(view, contexto = null) {
    updateState({ runtime: { viewAtual: view, contextoDetalhe: contexto, tabAtiva: 0 } });
    
    // MUDAR DE: behavior: 'smooth' -> PARA: behavior: 'auto'
    // Por que? O 'smooth' demora para subir. O 'auto' sobe na hora e a animação CSS (acima)
    // faz a entrada suave visualmente. É muito mais "app-like".
    window.scrollTo({ top: 0, behavior: 'auto' }); 

    if (['welcome', 'form', 'loading'].includes(view)) {
        RemoveAppMenu();
    }
}

// --- FUNÇÕES GLOBAIS ---

window.switchTab = (idx) => {
    AppState.runtime.tabAtiva = idx;
    renderApp();
};

window.switchDashboardTab = (tabName) => {
    AppState.runtime.tabDashboard = tabName;
    renderApp();
    setTimeout(() => {
        const activeTab = document.querySelector(`.tab-pill.active`);
        if (activeTab) {
            activeTab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
    }, 50);
};

window.openDetail = (id) => navigateTo('detail', id);
window.openDetailJornada = (tipo, index) => navigateTo('jornada_detail', { tipo, index });

// SUBSTITUA A FUNÇÃO window.navGoTo INTEIRA POR ESTA:

// ============================================================
// 1. NAVEGAÇÃO DO MENU (NAVBAR)
// ============================================================
window.navGoTo = (destino) => {
    
    // 1. Rota de Perfil/Ajuda (Abre a nova tela de suporte)
    if (destino === 'perfil') {
        return navigateTo('profile'); // Certifique-se de ter criado a ViewProfile
    }

    // Função auxiliar para processar as ações dentro do Dashboard
    const processarAcaoDashboard = () => {
        if (destino === 'dashboard') {
            // INÍCIO: Vai para aba Previsões e rola para o topo
            window.switchDashboardTab('previsoes');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } 
        else if (destino === 'mapa') {
            // CICLOS: Muda a aba para Ciclos
            window.switchDashboardTab('ciclos');
        } 
        else if (destino === 'diario') {
            // FERRAMENTAS: Muda a aba para Ferramentas
            window.switchDashboardTab('ferramentas');
        } 
        else if (destino === 'oraculo') {
            // ANÁLISES PROFUNDAS: Vai para Previsões e rola até a dobra dos cards
            window.switchDashboardTab('previsoes');
            
            // Pequeno delay para garantir que a aba carregou antes de rolar
            setTimeout(() => {
                const el = document.getElementById('section-analises');
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Efeito visual rápido para indicar onde chegou
                    el.style.transition = "opacity 0.3s";
                    el.style.opacity = '0.5';
                    setTimeout(() => el.style.opacity = '1', 300);
                }
            }, 300);
        }
    };

    // 2. Se já estiver no Dashboard, executa a ação direto
    if (AppState.runtime.viewAtual === 'dashboard') {
        processarAcaoDashboard();
    } else {
        // 3. Se estiver em outra tela (ex: detalhe), navega para o dashboard primeiro
        navigateTo('dashboard');
        // E executa a ação assim que chegar
        setTimeout(processarAcaoDashboard, 100);
    }
};

/* ============================================================
   2. CORREÇÃO: VOLTAR INTELIGENTE (DIAS DE PODER -> DASHBOARD)
   ============================================================ */
window.voltarSmartGlobal = () => {
    const viewAtual = AppState.runtime.viewAtual;
    const ctx = AppState.runtime.contextoDetalhe;

    // 1. Se estiver no Formulário de Amor -> Volta para Análises Profundas
    if (viewAtual === 'amor_form') {
        return window.navGoTo('oraculo'); 
    }

    // 2. Se estiver em Jornada (Ciclos, Desafios, Portais)
    if (viewAtual === 'jornada_detail' && ctx) {
        if (ctx.tipo === 'ciclo') AppState.runtime.tabDashboard = 'ciclos';
        else if (ctx.tipo === 'desafio') AppState.runtime.tabDashboard = 'desafios';
        else if (ctx.tipo === 'momento') AppState.runtime.tabDashboard = 'portais';
        
        return navigateTo('dashboard');
    }

    // 3. FERRAMENTAS (Volta para a aba Ferramentas)
    // REMOVI 'dias' DAQUI para ele não voltar mais para a aba errada
    const toolsContexts = ['sorte', 'cores', 'cristais', 'ervas'];
    if (toolsContexts.includes(ctx)) {
        return window.navGoTo('diario'); 
    }

    // 4. PREVISÕES (Volta para o Dashboard Principal)
    // ADICIONEI 'dias' AQUI. Agora ele se comporta como Ano/Mês/Dia Pessoal
    if (['dia', 'mes', 'ano', 'dias','id_quem'].includes(ctx)) {
        return window.navGoTo('dashboard');
    }

    // Fallback de Segurança
    window.navGoTo('dashboard');
};

/**
 * 3. RENDERIZADOR PRINCIPAL (ROUTER COM VIEW TRANSITIONS)
 */
function renderApp() {
    const appContainer = document.getElementById('app');
    if (!appContainer) return;
    
    const map = { 
        'welcome': ViewWelcome, 
        'form': ViewForm, 
        'loading': ViewLoading, 
        'dashboard': ViewDashboard, 
        'detail': ViewDetail, 
        'jornada_detail': ViewJornadaDetail,
        'amor_form': ViewAmorForm,
        'amor_resultado': ViewAmorResult,
        'horas_lista': ViewHorasLista,
        'hora_detalhe': ViewHoraDetalhe,
        'profile': ViewProfile,
        'casa_flow': ViewNumerologiaCasa 
    };
    
    // Função interna que faz a troca real do HTML
    const updateDOM = () => {
        if (map[AppState.runtime.viewAtual]) {
            appContainer.innerHTML = map[AppState.runtime.viewAtual]();
            
            if(AppState.runtime.viewAtual === 'form') bindForm();
            if(AppState.runtime.viewAtual === 'amor_form') bindAmorForm();
            
            if(AppState.runtime.viewAtual === 'dashboard') {
                 setTimeout(() => { 
                     renderProgressBar(); 
                 }, 100);
            }

            const telasSemMenu = ['welcome', 'form', 'loading'];
            if (!telasSemMenu.includes(AppState.runtime.viewAtual)) {
                RenderAppMenu(); 
            } else {
                RemoveAppMenu(); 
            }
        }
    };

    // --- A MÁGICA DA TRANSIÇÃO DE SAÍDA E ENTRADA ---
    // Se o navegador suportar, faz a animação cruzada.
    // Se não suportar (celulares muito velhos), faz a troca seca normal.
    if (document.startViewTransition) {
        document.startViewTransition(() => {
            updateDOM();
        });
    } else {
        updateDOM();
    }
}

/**
 * 4. VIEWS: INICIAIS
 */
const ViewWelcome = () => `
    <div class="view-container view-center animate-fade-in">
        <h3 class="welcome-subtitle">${AppTexts.welcome.subtitle}</h3>
        <h1 class="header-greeting-serif" style="font-size:3rem; line-height:1.1; margin:15px 0;">${AppTexts.welcome.titleMain}<br><span class="welcome-title-italic">${AppTexts.welcome.titleAlt}</span></h1>
        <p class="welcome-desc">${AppTexts.welcome.description}</p>
        <button class="btn-primary ripple" style="margin-top:30px;" onclick="navigateTo('form')">${AppTexts.welcome.btnStart}</button>
    </div>`;

const ViewForm = () => `
    <div class="view-container animate-fade-in" style="padding: 24px; display: flex; flex-direction: column; height: 100vh;">
        
        <button class="btn-back-circle ripple" onclick="navigateTo('welcome')">
            <i class="ph-bold ph-arrow-left"></i>
        </button>

        <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; max-width: 400px; margin: 0 auto; width: 100%;">
            
            <header style="text-align: center; margin-bottom: 40px;">
                <div class="icon-badge-pulse" style="margin: 0 auto 20px;">
                    <i class="ph-fill ph-sparkle"></i>
                </div>
                <h1 class="header-greeting-serif" style="font-size: 2.5rem; margin-bottom: 8px;">Vamos começar</h1>
                <p class="welcome-desc">Descubra o que os números revelam sobre o seu destino.</p>
            </header>

            <form id="userForm">
                <div class="input-group-premium">
                    <label class="form-label-premium">Como você se chama?</label>
                    <div class="input-wrapper">
                        <i class="ph-bold ph-user input-icon"></i>
                        <input type="text" id="inputNome" class="form-input-premium with-icon" placeholder="Seu primeiro nome" required>
                    </div>
                </div>

                <div class="input-group-premium" style="margin-top: 24px;">
    <label class="form-label-premium">Quando você nasceu?</label>
    <div class="input-wrapper">
        <i class="ph-bold ph-calendar-blank input-icon"></i>
        <input type="tel" 
               id="inputDataFormatted" 
               class="form-input-premium with-icon" 
               placeholder="DD/MM/AAAA" 
               maxlength="10" 
               inputmode="numeric" 
               required>
    </div>
</div>

                <button type="submit" class="btn-primary-premium ripple" style="margin-top: 40px; width: 100%; box-shadow: 0 10px 30px rgba(98, 0, 234, 0.2);">
                    Gerar Meu Mapa <i class="ph-bold ph-arrow-right" style="margin-left: 8px;"></i>
                </button>
            </form>

        </div>
    </div>`;

const ViewLoading = () => `
    <div class="view-container view-center animate-fade-in" style="height: 100vh; background: radial-gradient(circle at center, #FDF4FF 0%, #FFFFFF 80%);">
        
        <div class="loader-mystic-container">
            <div class="loader-ring"></div>
            <div class="loader-ring-2"></div>
            <i class="ph-fill ph-star-four loader-icon"></i>
        </div>

        <h2 class="loading-title-premium">Sintonizando sua Energia</h2>
        <p class="loading-desc-premium">Mapeando seus ciclos...</p>
    </div>`;
/**
 * VIEW: PERFIL & SUPORTE (COM BADGE PREMIUM)
 */
const ViewProfile = () => {
    const user = AppState.user;
    
    // Formata a data
    let dataFormatada = "Data não informada";
    if (user.dataNascimento) {
        const [ano, mes, dia] = user.dataNascimento.split('-');
        dataFormatada = `${dia}/${mes}/${ano}`;
    }

    return `
    <div class="view-container" style="background: var(--bg-body);">
        
        <div class="hero-header theme-purple animate-fade-in" style="padding-bottom: 80px;">
            <button class="btn-back-white" onclick="navGoTo('dashboard')">
                <i class="ph-bold ph-arrow-left"></i> Voltar
            </button>
            <div class="profile-avatar-container">
                <i class="ph-fill ph-user"></i>
            </div>
            
            <h1 class="hero-title" style="margin-bottom: 8px; font-size: 1.8rem;">${user.nome || 'Visitante'}</h1>
            
            <div style="display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%;">
                
                <i class="ph-fill ph-seal-check" style="color: #FFD700; font-size: 1.1rem; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));"></i>
                
                <span style="font-family: var(--font-sans); font-size: 0.95rem; font-weight: 700; color: #FFFFFF; letter-spacing: 0.5px; opacity: 1;">
                    Assinante Premium
                </span>
                
            </div>

        </div>

        <div class="reading-sheet animate-fade-in" style="margin-top: -40px;">
            
            <div class="content-section">
                <div class="section-header">
                    <div class="icon-box"><i class="ph-bold ph-identification-card"></i></div>
                    <h3 class="section-title">Seus Dados</h3>
                </div>
                <div class="text-body" style="background: #FFFFFF; padding: 20px; border-radius: 16px; border: 1px solid #E2E8F0; box-shadow: 0 4px 10px rgba(0,0,0,0.02);">
                    <p style="margin-bottom: 8px; color: #64748B; font-size: 0.9rem;">Nome Completo</p>
                    <p style="margin-bottom: 16px; color: #1E293B; font-weight: 700; font-size: 1.1rem;">${user.nome || '-'}</p>
                    
                    <div style="height: 1px; background: #F1F5F9; margin-bottom: 16px;"></div>
                    
                    <p style="margin-bottom: 8px; color: #64748B; font-size: 0.9rem;">Data de Nascimento</p>
                    <p style="margin-bottom: 0; color: #1E293B; font-weight: 700; font-size: 1.1rem;">${dataFormatada}</p>
                </div>
            </div>

            <div class="content-section" style="margin-top: 30px;">
                <div class="section-header">
                    <div class="icon-box" style="background: #F3E5F5; color: #7B1FA2;"><i class="ph-bold ph-life-buoy"></i></div>
                    <h3 class="section-title">Central de Ajuda</h3>
                </div>
                
                <div class="didactic-box theme-purple" style="display: flex; flex-direction: column; gap: 4px;">
                    
                    <h4 style="margin-bottom: 12px; display:flex; align-items:center; gap:8px; color: #1E293B;">
                        <i class="ph-bold ph-chat-circle-text"></i> Precisa de ajuda?
                    </h4>
                    
                    <p class="help-box-content" style="margin-bottom: 20px; line-height: 1.6;">
                        Entre em contato por e-mail para relatar algum erro no aplicativo, tirar dúvidas sobre sua leitura ou enviar sugestões.
                    </p>
                    
                    <p style="margin-bottom: 2px; font-size: 0.9rem; font-weight: 600; color: #475569;">E-mail:</p>
                    
                    <span class="contact-email-text" style="font-weight: 800; color: #1E293B; font-size: 0.9rem; word-break: break-all;">
                        contato@meumapanumerologico.com.br
                    </span>

                </div>
            </div>

            <div style="height: 120px;"></div>
        </div>
    </div>`;
};

/**
 * 5. VIEW: DASHBOARD (HERO UNIFICADO + LEI DA FONTE ÚNICA)
 */
const ViewDashboard = () => {
    // 1. Verificação de Segurança (Ciclos)
    const c = AppState.user.ciclos;
    if (!c) return navigateTo('welcome');

    // 2. Recuperação de Estado (Aba Ativa)
    const tabDash = AppState.runtime.tabDashboard || 'previsoes';
    
    // 3. Dados de Data e Hora
    const dObj = new Date();
    const dataWidget = `${String(dObj.getDate()).padStart(2, '0')}/${String(dObj.getMonth() + 1).padStart(2, '0')}`;
    const diaSemana = dObj.toLocaleDateString('pt-BR', { weekday: 'long' });
    
    // --- NOVO: Lógica de Saudação Personalizada ---
    const saudacao = Utils.getSaudacao(); 
    // Pega o primeiro nome ou usa "Visitante" se não tiver
    const primeiroNome = AppState.user.nome ? AppState.user.nome.split(' ')[0] : 'Visitante';
    // ----------------------------------------------

    // 4. Conexão com o Conteúdo (dados.js)
    const resumoDia = (typeof TextosDia !== 'undefined' && TextosDia[c.dia]) 
        ? TextosDia[c.dia].subtitulo : "Sincronize sua energia.";

    const heroVibrationClass = `theme-day-${c.dia}`; 

    return `
    <div class="dashboard-wrapper animate-fade-in">
        
        <header class="hero-unified ${heroVibrationClass} ripple" onclick="openDetail('dia')">
            
            <div class="hero-header-top">
                <span class="hero-greeting-text">
                    ${saudacao.toUpperCase()}, ${primeiroNome.toUpperCase()}
                </span>

                <span class="hero-date-text">
                    ${dataWidget} • ${diaSemana.toUpperCase()}
                </span>
            </div>

            <div class="hero-main-content">
                <div class="hero-number-display">
                    <i class="ph-fill ph-calendar-star"></i>
                </div>
                <div class="hero-text-group">
                    <span class="hero-label-internal">ORIENTAÇÃO PARA HOJE:</span>
                    <p class="hero-message">${resumoDia}</p>
                </div>
                <div class="hero-action-icon"><i class="ph-bold ph-caret-right"></i></div>
            </div>

        </header>

        <div class="content-sheet-white">
            <nav class="tabs-nav-container">
                <div class="tabs-scroll">
                    ${['Previsões', 'Ciclos', 'Desafios', 'Portais', 'Ferramentas'].map(t => {
                        const id = t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                        const activeClass = tabDash === id ? 'active' : '';
                        return `<button class="tab-pill ${activeClass}" onclick="switchDashboardTab('${id}')">${t}</button>`;
                    }).join('')}
                </div>
            </nav>

            <main class="grid-content-area">
                ${renderDashboardContent(tabDash, c)}
            </main>
        </div>
    </div>`;
};

function renderDashboardContent(tab, c) {
    const j = c.jornadaVida;
    const anoAtual = new Date().getFullYear();
    const anoNasc = parseInt(AppState.user.dataNascimento.split('-')[0]); 
    let html = ""; 

    if (tab === 'previsoes') {
        html = `
        <div class="grid-cards-premium">
            <div class="card-premium cp-1" onclick="openDetail('ano')">
                <i class="ph-fill ph-planet"></i> 
                <h3>Ano Pessoal</h3>
                <p>Previsão dos Próximos 12 Meses</p>
            </div>

            <div class="card-premium cp-2" onclick="openDetail('mes')">
                <i class="ph-fill ph-moon-stars"></i>
                <h3>Mês Pessoal</h3>
                <p>Tendências para os Próximos Dias</p>
            </div>

            <div class="card-premium cp-4" onclick="openDetail('id_quem')">
                <i class="ph-fill ph-diamond"></i>
                <h3>Sua Essência</h3>
                <p>Identidade vibracional</p>
            </div>

            <div class="card-premium cp-3" onclick="openDetail('dias')">
                <i class="ph-fill ph-calendar-star"></i>
                <h3>Dias de Poder</h3>
                <p>Suas datas favoráveis</p>
            </div>
        </div>
        
        <div class="section-block" style="padding: 0 24px; margin-top: 35px; margin-bottom: 40px;">
    <h3 id="section-analises" class="special-section-title"><i class="ph-fill ph-sparkle"></i> Análises Profundas</h3>
    
    <div class="premium-banner theme-love ripple" onclick="navigateTo('amor_form')">
                
                <div class="badge-tag badge-new" style="position: absolute; top: 16px; right: 16px; background: rgba(255,255,255,0.25); color: #FFFFFF; border: none; font-size: 0.7rem; font-weight: 700; padding: 4px 12px; border-radius: 50px;">
                    Novo
                </div>
                
                <div class="banner-icon" style="background: rgba(255,255,255,0.2); color: #FFFFFF;">
                    <i class="ph-fill ph-heart"></i>
                </div>
                
                <div class="banner-content">
                    <h4 class="banner-title" style="color: #FFFFFF; margin: 0 0 4px 0; font-size: 1.25rem; font-weight: 700;">Numerologia do Amor</h4>
                    <p class="banner-desc" style="color: rgba(255,255,255,0.9); margin: 0; font-size: 0.9rem;">Descubra a compatibilidade do casal</p>
                </div>
                
                <i class="ph-bold ph-caret-right banner-arrow" style="color: #FFFFFF;"></i>
            </div>

            <div class="premium-banner theme-house ripple" onclick="navigateTo('casa_flow')" style="background: linear-gradient(135deg, #6A5ACD 0%, #483D8B 100%); position: relative; overflow: hidden; border-radius: 24px; padding: 20px; display: flex; align-items: center; box-shadow: 0 8px 24px rgba(72, 61, 139, 0.3);">
    
    <div class="badge-tag badge-exclusive" style="position: absolute; top: 16px; right: 16px; background: rgba(255,255,255,0.20); color: #FFFFFF; border: none; font-size: 0.7rem; font-weight: 700; padding: 4px 12px; border-radius: 50px;">
        Exclusivo
    </div>
    
    <div class="banner-icon" style="background: rgba(255,255,255,0.15); color: #FFFFFF; width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 16px;">
        <i class="ph-fill ph-house-line" style="font-size: 28px;"></i>
    </div>
    
    <div class="banner-content" style="flex: 1;">
        <h4 class="banner-title" style="color: #FFFFFF; margin: 0 0 4px 0; font-size: 1.25rem; font-weight: 700;">Energia da Casa</h4>
        <p class="banner-desc" style="color: rgba(255,255,255,0.9); margin: 0; font-size: 0.9rem;">Harmonize seu lar e prospere</p>
    </div>
    
    <i class="ph-bold ph-caret-right banner-arrow" style="color: #FFFFFF; opacity: 0.8; font-size: 20px;"></i>

</div>
        </div>`;
    }

    else if (tab === 'ciclos') {
        html = `
        <div class="section-block" style="padding: 0 24px;">
            <div class="timeline-container">
                <div class="timeline-line"><div id="life-progress-bar" class="timeline-fill"></div></div>
                
                ${j.ciclosVida.map((item, idx) => {
                    const isCurrent = (anoAtual >= item.inicio && (item.fim === 9999 || anoAtual <= item.fim));
                    const isPast = !isCurrent && anoAtual > item.fim;
                    const statusClass = isCurrent ? "card-status-current active" : (isPast ? "card-status-past opacity-reduced" : "card-status-future");
                    const humanRange = Utils.formatYearRange(item.inicio, item.fim);

                    return `
                    <div class="timeline-step ${statusClass}" onclick="openDetailJornada('ciclo', ${idx})">
                        ${isCurrent ? `<div class="tag-current">ATUAL</div>` : ''}
                        <div class="cycle-icon-box">
                            <i class="ph-fill ${isCurrent ? 'ph-hourglass-high' : 'ph-hourglass'}"></i>
                        </div>
                        <div class="step-info">
                            <span class="label-tiny">${idx + 1}ª FASE DA VIDA</span>
                            <span class="cycle-years">${humanRange}</span>
                        </div>
                        <i class="ph-bold ph-caret-right nav-arrow"></i>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }

    else if (tab === 'desafios') {
        html = `
        <div class="section-block" style="padding: 0 24px;">
            <div class="timeline-container">
                <div class="timeline-line" style="top: 30px; bottom: 50px;"></div>

                ${j.desafios.map((d, idx) => {
                    const ref = (idx < 2) ? j.ciclosVida[idx] : { inicio: anoNasc, fim: 9999 };
                    const humanRange = Utils.formatYearRange(ref.inicio, ref.fim);
                    const faseNome = AppTexts.dashboard.labelsFases[idx];
                    
                    // Lógica de Estado: Apenas os desafios temporais (0 e 1) recebem tag "Atual"
                    const isCurrent = (idx < 2 && anoAtual >= ref.inicio && anoAtual <= ref.fim);
                    const statusClass = isCurrent ? "card-status-current active" : "card-status-future";
                    
                    // Ícones semânticos para cada fase
                    const iconMap = [
                        'ph-plant',      // Juventude (Crescimento)
                        'ph-fire',       // Maturidade (Potência)
                        'ph-infinity'    // Vida Toda (Constância)
                    ];
                    const icon = iconMap[idx] || 'ph-lightning';

                    return `
                    <div class="timeline-step ${statusClass} ripple" onclick="openDetailJornada('desafio', ${idx})">
                        ${isCurrent ? `<div class="tag-current">ATUAL</div>` : ''}
                        
                        <div class="cycle-icon-box" style="${idx === 2 ? 'color: var(--c-day-7); background: #F3E5F5;' : ''}">
                            <i class="ph-fill ${icon}"></i>
                        </div>
                        
                        <div class="step-info">
                            <span class="label-tiny">${idx === 2 ? 'DESAFIO MAIOR' : 'DESAFIO TEMPORAL'}</span>
                            <h4 class="card-title-primary" style="font-size: 1.1rem; margin-bottom: 2px;">${faseNome}</h4>
                            <span class="cycle-years" style="font-size: 0.9rem; font-weight: 500; opacity: 0.8;">${humanRange}</span>
                        </div>
                        
                        <i class="ph-bold ph-caret-right nav-arrow"></i>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }
	
	 else if (tab === 'portais') {
        html = `
        <div class="section-block" style="padding: 0 24px;">
            <div class="timeline-container">
                <div class="timeline-line" style="top: 30px; bottom: 50px;"></div>

                ${j.momentos.map((m, idx) => {
                    const frase = AppTexts.dashboard.momentosDefinicoes[idx] || AppTexts.dashboard.momentoEvolucao;
                    const startYear = idx === 0 ? anoNasc : m.inicio;
                    
                    // Lógica de Estado
                    const isCurrent = (anoAtual >= startYear && (m.fim === 9999 || anoAtual < m.fim));
                    
                    // Adicionamos a classe 'special-portal-card' para o CSS atacar
                    const statusClass = isCurrent ? "card-status-current active special-portal-card" : "card-status-future special-portal-card";
                    const humanRange = Utils.formatYearRange(startYear, m.fim);

                    return `
                    <div class="timeline-step ${statusClass} ripple" onclick="openDetailJornada('momento', ${idx})">
                        ${isCurrent ? `<div class="tag-current portal-tag">ATUAL</div>` : ''}
                        
                        <div class="cycle-icon-box portal-icon">
                            <i class="ph-fill ph-sparkle"></i> </div>
                        
                        <div class="step-info">
                            <span class="label-tiny portal-label">${idx + 1}º PORTAL DE EVOLUÇÃO</span>
                            <h4 class="card-title-primary" style="margin-bottom: 4px;">${humanRange}</h4>
                            <p class="portal-desc">"${frase}"</p>
                        </div>
                        
                        <i class="ph-bold ph-caret-right nav-arrow"></i>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }

    else if (tab === 'ferramentas') {
        const tools = [
            // Ajuste aqui: verifique se sua biblioteca usa 'ph-clock' ou 'ph-clock-fill'
            { id: 'horas',    icon: 'ph-clock',       label: 'Horas Iguais',       theme: 'tool-indigo' },
            { id: 'sorte',    icon: 'ph-clover',      label: 'Números da Sorte',   theme: 'tool-emerald' },
            
            { id: 'cores',    icon: 'ph-paint-brush', label: 'Cromoterapia',       theme: 'tool-rose' }, // Mudei para paint-brush que é mais comum
            { id: 'cristais', icon: 'ph-diamond',     label: 'Cristais',           theme: 'tool-violet' },
            { id: 'ervas',    icon: 'ph-plant',       label: 'Ervas e Banhos',     theme: 'tool-cyan' },
        ];

        html = `
        <div class="section-block" style="padding: 20px 24px 120px;"> <div class="grid-tools-container">
                ${tools.map(t => {
                    const clickAction = t.id === 'horas' ? "navigateTo('horas_lista')" : `openDetail('${t.id}')`;
                    return `
                    <div class="tool-card ripple ${t.theme}" onclick="${clickAction}">
                        <div class="tool-icon-bubble">
                            <i class="ph-fill ${t.icon}"></i>
                        </div>
                        <h4 class="tool-title">${t.label}</h4>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }
    
    else {
        html = `<div style="padding:40px; text-align:center;">Conteúdo em carregamento...</div>`;
    }

    return `<div class="tab-content-wrapper">${html}</div>`;
}

/**
 * 6. VIEW: DETALHES UNIFICADA (PREVISÕES E CICLOS)
 * Atualizada com Títulos de Impacto e ESCASSEZ (Time Capsule).
 */
const ViewDetail = () => {
    const ctx = AppState.runtime.contextoDetalhe;
    
    // Proteção básica: Se não tem usuário, volta pro início
    if (!AppState.user || !AppState.user.nome) return navigateTo('welcome');

    // 1. Roteamento para Ferramentas (que têm layout próprio)
    if (['sorte', 'cores', 'cristais', 'ervas', 'dias', 'id_quem'].includes(ctx)) {
        return renderFerramentaDetail(ctx);
    }

    const c = AppState.user.ciclos;
    
    // Proteção: Se não calculou os ciclos, volta pro loading
    if (!c) return navigateTo('loading');

    // 2. DICIONÁRIO DE ARQUÉTIPOS (Títulos de Impacto)
    const titulosImpacto = {
        1: "Novos Começos e Ação",
        2: "Parceria e Paciência",
        3: "Expressão e Criatividade",
        4: "Trabalho e Ordem",
        5: "Mudança e Liberdade",
        6: "Amor e Harmonia",
        7: "Análise e Sabedoria",
        8: "Justiça e Conquista",
        9: "Balanço e Finalizações",
        11: "Inspiração Mestra",
        22: "Construção de Mestre"
    };

    let headInfo = { label: "", concept: "", title: "", desc: "" };
    let contentBody = "";
    let explanationText = "";

    // ============================================================
    // NOVO: LÓGICA DE ESCASSEZ (CÁLCULO DE TEMPO)
    // ============================================================
    const getScarcityHTML = (tipo) => {
    const hoje = new Date();
    let mensagem = "";
    let icone = "ph-hourglass-high"; 

    if (tipo === 'dia') {
        const horasRestantes = 24 - hoje.getHours();
        icone = "ph-moon-stars";
        mensagem = `O ciclo deste dia se encerra em <strong>${horasRestantes} horas</strong>. Volte para consultar a orientação do próximo dia.`;
    } 
    else if (tipo === 'mes') {
        const ultimoDiaMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
        const diasRestantes = ultimoDiaMes.getDate() - hoje.getDate();
        icone = "ph-calendar-check";
        const diaStr = diasRestantes === 1 ? "dia" : "dias";
        mensagem = `Restam <strong>${diasRestantes} ${diaStr}</strong> para a conclusão deste Mês Pessoal. Aproveite os próximos dias e volte para consultar as novas orientações do próximo mês.`;
    } 
    else if (tipo === 'ano') {
        const fimAno = new Date(hoje.getFullYear(), 11, 31);
        const diffTime = Math.abs(fimAno - hoje);
        const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
        icone = "ph-planet";
        mensagem = `Faltam exatos <strong>${diasRestantes} dias</strong> para você entrar em um novo ciclo. Volte para consultar a próxima orientação.`;
    } else {
        return ""; 
    }

    // --- HTML ATUALIZADO COM O ANEL SVG ---
    // Adicionamos um <svg> complexo dentro do box do ícone.
    // Ele tem um gradiente (defs) e um círculo que será animado.
    return `
        <div class="scarcity-card animate-fade-in" style="animation-delay: 0.3s;">
            <div class="scarcity-icon-box relative-box">
                
                <svg class="timer-ring-svg" viewBox="0 0 60 60">
                    <defs>
                        <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" style="stop-color:#4338CA;stop-opacity:1" /> <stop offset="100%" style="stop-color:#C084FC;stop-opacity:1" /> </linearGradient>
                    </defs>
                    <circle class="ring-bg" cx="30" cy="30" r="28" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="2" />
                    <circle class="ring-active" cx="30" cy="30" r="28" fill="none" stroke="url(#ringGradient)" stroke-width="3" stroke-linecap="round" />
                </svg>

                <i class="ph-fill ${icone} icon-relative"></i>
            </div>
            <div class="scarcity-content">
                <p>${mensagem}</p>
            </div>
        </div>
    `;
};

    // --- LÓGICA DO ANO PESSOAL ---
    if (ctx === 'ano') {
        const d = TextosAno ? TextosAno[c.ano] : null; // Proteção se TextosAno não existir
        
        if (d) {
            headInfo = { 
                label: "ANO PESSOAL", 
                concept: c.ano, 
                // Usa o título de impacto ou fallback
                title: titulosImpacto[c.ano] || `Ano Pessoal ${c.ano}`, 
                desc: d.subtitulo 
            };
            
            explanationText = `<div class="didactic-box theme-orange"><p><strong>${TextosExplicativos.previsoes.ano.titulo}:</strong> ${TextosExplicativos.previsoes.ano.texto}</p></div>`;
            
            contentBody = `
                ${explanationText}
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-book-open"></i></div><h3 class="section-title">Visão Geral</h3></div>
                    <div class="text-body">${d.visao}</div>
                </div>
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-sparkle"></i></div><h3 class="section-title">O Cenário</h3></div>
                    <div class="text-body">${d.cenario}</div>
                </div>
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-heart"></i></div><h3 class="section-title">No Amor</h3></div>
                    <div class="text-body">${d.noamor}</div>
                </div>
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-briefcase"></i></div><h3 class="section-title">No Trabalho</h3></div>
                    <div class="text-body">${d.trabalho}</div>
                </div>
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-warning-circle"></i></div><h3 class="section-title">O Alerta do Mentor</h3></div>
                    <div class="text-body">${d.alerta}</div>
                </div>
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-house-line"></i></div><h3 class="section-title">O Dever de Casa</h3></div>
                    <div class="text-body">${d.dever}</div>
                </div>
            `;
        }

    // --- LÓGICA DO MÊS PESSOAL ---
    } else if (ctx === 'mes') {
        const d = TextosMes ? TextosMes[c.mes] : null;

        if (d) {
            headInfo = { 
                label: "MÊS PESSOAL", 
                concept: c.mes, 
                title: titulosImpacto[c.mes] || `Mês Pessoal ${c.mes}`, 
                desc: d.subtitulo 
            };
            
            explanationText = `<div class="didactic-box theme-blue"><p><strong>${TextosExplicativos.previsoes.mes.titulo}:</strong> ${TextosExplicativos.previsoes.mes.texto}</p></div>`;
            
            contentBody = `
                ${explanationText}
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-calendar-check"></i></div><h3 class="section-title">Clima do Mês</h3></div>
                    <div class="text-body">${d.texto}</div>
                </div>
                ${d.topicos ? d.topicos.map(item => `
                    <div class="content-section">
                        <div class="section-header">
                            <div class="icon-box"><i class="ph-bold ${item.i}"></i></div>
                            <h3 class="section-title">${item.t}</h3>
                        </div>
                        <div class="text-body">${item.d}</div>
                    </div>
                `).join('') : ''}
            `;
        }

    // --- LÓGICA DO DIA PESSOAL ---
    } else if (ctx === 'dia') {
        const d = TextosDia ? TextosDia[c.dia] : null;

        if (d) {
            headInfo = { 
                label: "DIA PESSOAL", 
                concept: c.dia, 
                title: titulosImpacto[c.dia] || `Dia Pessoal ${c.dia}`, 
                desc: d.subtitulo 
            };
            
            explanationText = `<div class="didactic-box theme-green"><p><strong>${TextosExplicativos.previsoes.dia.titulo}:</strong> ${TextosExplicativos.previsoes.dia.texto}</p></div>`;

            contentBody = `
                ${explanationText}
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-sun"></i></div><h3 class="section-title">Clima do Dia</h3></div>
                    <div class="text-body">${d.texto}</div>
                </div>
                ${d.topicos ? d.topicos.map(item => `
                    <div class="content-section">
                        <div class="section-header">
                            <div class="icon-box"><i class="ph-bold ${item.i}"></i></div>
                            <h3 class="section-title">${item.t}</h3>
                        </div>
                        <div class="text-body">${item.d}</div>
                    </div>
                `).join('') : ''}
            `;
        }
    } 
    // Fallback para outros contextos (Momentos, Desafios) se necessário
    else {
        contentBody = `<div class="text-body" style="text-align:center; padding: 20px;">Detalhes em construção...</div>`;
    }

    // Renderização Final
    return `
    <div class="view-container" style="padding:0; background:var(--bg-sheet);">
        <div class="hero-header theme-orange animate-fade-in">
            <button class="btn-back-white" onclick="voltarSmartGlobal()"><i class="ph-bold ph-arrow-left"></i> Voltar</button>
            <span class="hero-label"><i class="ph-fill ph-star"></i> ${headInfo.label}</span>
            <div class="hero-number">${headInfo.concept}</div>
            <h1 class="hero-title">${headInfo.title}</h1>
        </div>
        <div class="reading-sheet animate-fade-in">
            ${contentBody}
            
            ${getScarcityHTML(ctx)}

            <div style="height: 60px;"></div> </div>
    </div>`;
};

/* ============================================================
   7. RENDERIZADOR DE FERRAMENTAS (CABEÇALHO LIMPO)
   Sem números grandes no topo das ferramentas gerais
   ============================================================ */
function renderFerramentaDetail(tipo) {
    // 1. Recupera dados do usuário e cálculos
    if (!AppState.user || !AppState.user.ciclos) return navigateTo('dashboard');

    const u = AppState.user.ciclos;
    
    // Calcula o dia reduzido (1-9) para buscar nos arrays de Ervas/Cores/Cristais
    const diaNasc = parseInt(AppState.user.dataNascimento.split('-')[2]);
    const diaReduzido = Logic.reduzir(diaNasc); 
    
    // 2. Variáveis para o fluxo PADRÃO (Ferramentas normais)
    let themeClass = "theme-blue";
    let iconClass = "ph-star";
    let title = "";
    let subtitle = "";
    // let conceptDisplay = ""; // NÃO USAMOS MAIS NO CABEÇALHO PADRÃO
    let contentBody = "";    
    let orientacaoBox = "";

    // 3. Verifica se é uma ferramenta padrão (Sorte, Cores, Dias, Cristais, Ervas)
    if (typeof ConteudoFerramentas !== 'undefined' && ConteudoFerramentas[tipo]) {
        const txt = ConteudoFerramentas[tipo];
        title = txt.titulo;
        subtitle = txt.subtitulo;
        
        orientacaoBox = `
            <div class="didactic-box" style="margin-top: 30px; background: #f8fafc; border-left: 4px solid var(--c-primary); padding: 20px; border-radius: 12px;">
                <h4 style="color: var(--c-primary); margin-bottom: 8px; font-size: 0.95rem; display: flex; align-items: center; gap: 8px;">
                    <i class="ph-fill ph-star"></i> Orientação
                </h4>
                <p style="font-style: italic; color: #475569; margin: 0; font-size: 0.9rem; line-height: 1.5;">
                    "${txt.orientacao}"
                </p>
            </div>
        `;

        // Lógica de conteúdo para ferramentas padrão...
        if (tipo === 'sorte') {
            themeClass = "theme-green"; iconClass = "ph-clover";
            // conceptDisplay removido do header, o conteúdo já está no body
            
            contentBody = `
                <div class="content-section">
                    <h3 class="section-title" style="margin-bottom:15px; font-size:1rem;">Seus Números de Poder</h3>
                    <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                        ${u.extras.numerosSorte.map(n => `
                            <div style="width: 50px; height: 50px; background:#E8F5E9; color:#2E7D32; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:1.2rem; box-shadow:0 2px 5px rgba(0,0,0,0.05);">
                                ${n}
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-lightbulb"></i></div><h3 class="section-title">O Conceito</h3></div><div class="text-body">${txt.conceito}</div></div>
                <div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-steps"></i></div><h3 class="section-title">Como funciona (Passo a Passo)</h3></div><div class="text-body" style="background: #F8FAFC; padding: 20px; border-radius: 12px; border: 1px solid #E2E8F0; font-size: 0.95rem;">${txt.passoapasso}</div></div>
                <div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-key"></i></div><h3 class="section-title">Por que funciona?</h3></div><div class="text-body">${txt.porque}</div></div>
                <div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-check-circle"></i></div><h3 class="section-title">Onde utilizar</h3></div><div class="text-body">${txt.onde}</div></div>
                <div class="didactic-box theme-purple" style="margin-top: 20px;"><h4 style="margin-bottom: 10px; display:flex; align-items:center; gap:8px;"><i class="ph-fill ph-sparkle"></i> Conceito-Chave</h4><p style="margin: 0; line-height: 1.6;">${txt.conclusao}</p></div>
            `;
        } 
        else if (tipo === 'cores') {
            themeClass = "theme-rose"; iconClass = "ph-palette";
            const dados = (typeof DadosCores !== 'undefined') ? DadosCores[diaReduzido] : { hex: ['#ccc'], texto: "Cor Padrão" };
            // Como removemos do header, vamos colocar as cores no topo do conteúdo
            contentBody = `
            <div class="content-section" style="text-align:center; margin-bottom:20px;">
                <div style="display:flex; gap:12px; justify-content:center;">${dados.hex.map(c => `<div style="width:50px; height:50px; border-radius:50%; background:${c}; border:3px solid rgba(255,255,255,0.3); box-shadow: 0 4px 10px rgba(0,0,0,0.15);"></div>`).join('')}</div>
            </div>
            <div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-paint-brush"></i></div><h3 class="section-title">Sua Paleta Pessoal</h3></div><div class="text-body">${dados.texto}</div></div><div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-book-open"></i></div><h3 class="section-title">Poder Vibracional</h3></div><div class="text-body">${txt.descricao}</div></div><div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-house"></i></div><h3 class="section-title">Onde Aplicar</h3></div><div class="text-body">${txt.uso}</div></div>`;
        }
        else if (tipo === 'dias') {
            themeClass = "theme-amber"; iconClass = "ph-calendar-check";
            // conceptDisplay = u.extras.diasFavoraveis.slice(0,4).join(", ") + "..."; // Removido
            contentBody = `<div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-waves"></i></div><h3 class="section-title">Como funciona</h3></div><div class="text-body">${txt.descricao}</div></div><div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-list-numbers"></i></div><h3 class="section-title">Sua Agenda de Poder</h3></div><div class="text-body"><p style="margin-bottom:15px; color:#4b5563;">Seus dias favoráveis neste mês são:</p><div style="display:flex; flex-wrap:wrap; gap:10px; margin-bottom:20px;">${u.extras.diasFavoraveis.map(d => `<div style="background:#FFF8E1; color:#F57F17; border: 1px solid #FFECB3; padding:8px 16px; border-radius:20px; font-weight:700; font-size: 1rem; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">Dia ${d}</div>`).join('')}</div>${txt.uso}</div></div>`;
        }
        else if (tipo === 'cristais') {
            themeClass = "theme-purple"; iconClass = "ph-diamond";
            const dados = (typeof DadosCristais !== 'undefined') ? DadosCristais[diaReduzido] : { nome: "Quartzo", desc: "Cristal Universal" };
            // Movemos o nome do cristal para o conteúdo
            contentBody = `
            <div style="text-align:center; margin-bottom:30px;"><span style="font-size:2.2rem; line-height:1.1; font-family:var(--font-serif); color:var(--c-primary);">${dados.nome}</span></div>
            <div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-sparkle"></i></div><h3 class="section-title">Propriedade</h3></div><div class="text-body"><p>${dados.desc}</p></div></div><div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-info"></i></div><h3 class="section-title">Conceito</h3></div><div class="text-body">${txt.descricao}</div></div><div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-hand-palm"></i></div><h3 class="section-title">Como Usar</h3></div><div class="text-body">${txt.uso}</div></div>`;
        }
        else if (tipo === 'ervas') {
            themeClass = "theme-green"; iconClass = "ph-plant";
            const dados = (typeof DadosErvas !== 'undefined') ? DadosErvas[diaReduzido] : { nome: "Alecrim", desc: "Erva Universal" };
            // Movemos o nome da erva para o conteúdo
            contentBody = `
            <div style="text-align:center; margin-bottom:30px;"><span style="font-size:2.2rem; line-height:1.1; font-family:var(--font-serif); color:#2E7D32;">${dados.nome}</span></div>
            <div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-leaf"></i></div><h3 class="section-title">Benefícios</h3></div><div class="text-body"><p>${dados.desc}</p></div></div><div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-info"></i></div><h3 class="section-title">Conceito</h3></div><div class="text-body">${txt.descricao}</div></div><div class="content-section"><div class="section-header"><div class="icon-box"><i class="ph-bold ph-drop"></i></div><h3 class="section-title">Ritual</h3></div><div class="text-body">${txt.uso}</div></div>`;
        }
    } 
    
    // 4. CASO ESPECIAL: IDENTIDADE (MANTIDO INTACTO)
    else if (tipo === 'id_quem') {
        const dId = (typeof ConteudoIdentidade !== 'undefined') ? ConteudoIdentidade[u.identidade] : { textoQuem: "...", textoPercepcao: "...", textoPadrao: "..." };
        
        return `
        <div class="view-container" style="padding:0; background:var(--bg-sheet);">
            <div class="hero-header theme-purple animate-fade-in">
                <button class="btn-back-white" onclick="voltarSmartGlobal()">
                    <i class="ph-bold ph-arrow-left"></i> Voltar
                </button>
                
                <span class="hero-label"><i class="ph-fill ph-fingerprint"></i> SUA ESSÊNCIA</span>
                
                <h1 class="hero-title" style="margin-top: 24px; font-size: 1.1rem; font-weight: 400; opacity: 0.9; line-height: 1.4;">
                    Você é representado(a) pela energia do número:
                </h1>
                
                <div class="hero-number-xl" style="font-size: 6rem; margin-top: 10px; margin-bottom: 10px;">
                    ${u.identidade}
                </div>
            </div>
            
            <div class="reading-sheet animate-fade-in" style="animation-delay: 0.1s;">
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-user"></i></div><h3 class="section-title">Quem é você</h3></div>
                    <div class="text-body">${dId.textoQuem}</div>
                </div>
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-eye"></i></div><h3 class="section-title">Como te veem</h3></div>
                    <div class="text-body">${dId.textoPercepcao}</div>
                </div>
                <div class="content-section">
                    <div class="section-header"><div class="icon-box"><i class="ph-bold ph-lightning"></i></div><h3 class="section-title">Seu Padrão</h3></div>
                    <div class="text-body">${dId.textoPadrao}</div>
                </div>
                <div style="height: 60px;"></div>
            </div>
        </div>`;
    }

    // 5. RETORNO PADRÃO (SEM O NÚMERO GRANDE NO HEADER)
    return `
    <div class="view-container" style="padding:0; background:var(--bg-sheet);">
        <div class="hero-header ${themeClass} animate-fade-in">
            <button class="btn-back-white" onclick="voltarSmartGlobal()">
                <i class="ph-bold ph-arrow-left"></i> Voltar
            </button>
            <span class="hero-label"><i class="ph-fill ${iconClass}"></i> FERRAMENTA</span>
            
            <h1 class="hero-title" style="margin-top: 10px;">${title}</h1>
            <p class="hero-subtitle">"${subtitle}"</p>
        </div>
        
        <div class="reading-sheet animate-fade-in" style="animation-delay: 0.1s;">
            ${contentBody}
            ${orientacaoBox} 
            <div style="height: 60px;"></div> </div>
    </div>`;
}

/**
 * 8. VIEW: JORNADA (CORRIGIDA COM VOLTAR INTELIGENTE)
 */
const ViewJornadaDetail = () => {
    const ctx = AppState.runtime.contextoDetalhe; 
    if (!ctx) return navigateTo('dashboard');
    const { tipo, index } = ctx; 
    const c = AppState.user.ciclos.jornadaVida;
    const anoNasc = parseInt(AppState.user.dataNascimento.split('-')[0]);
    
    let item, base, tituloHero, mappedKey;
    
    if (tipo === 'ciclo') { item = c.ciclosVida[index]; base = TextosJornada.ciclo; tituloHero = `Ciclo ${index + 1}`; mappedKey = 'ciclos'; }
    else if (tipo === 'desafio') { item = c.desafios[index]; base = TextosJornada.desafio; tituloHero = AppTexts.dashboard.labelsFases[index]; mappedKey = 'desafios'; }
    else { item = c.momentos[index]; base = TextosJornada.momento; tituloHero = `Momento ${index + 1}`; mappedKey = 'momentos'; }

    let itemData = (tipo === 'desafio') ? (index < 2 ? c.ciclosVida[index] : {inicio: anoNasc, fim: 9999}) : item;
    let sYear = (tipo === 'momento' && index === 0) ? anoNasc : itemData.inicio;
    let humanDuration = Utils.formatYearRange(sYear, itemData.fim);

    const introExplanation = TextosExplicativos[mappedKey] && TextosExplicativos[mappedKey][index]
        ? `<div class="didactic-box"><p>${TextosExplicativos[mappedKey][index]}</p></div>` : "";

    const chaveNome = (tipo === 'desafio') ? null : `${tipo}${index + 1}`;
    const colecaoConteudos = (tipo === 'desafio') ? base.conteudos : base.conteudos[chaveNome];
    const conteudosVibracao = colecaoConteudos ? colecaoConteudos[item.num] : null;

    const cardsHTML = base.secoes.map((secao, i) => {
        const texto = (conteudosVibracao && conteudosVibracao[i]) ? conteudosVibracao[i] : "Conteúdo em análise vibracional.";
        return `<div class="content-section"><h3 class="section-title">${secao}</h3><div class="text-body">${texto}</div></div>`;
    }).join('');

    return `
    <div class="view-container" style="padding:0;">
        <div class="hero-header theme-green animate-fade-in">
            <button class="btn-back-white" onclick="voltarSmartGlobal()">
                <i class="ph-bold ph-arrow-left"></i> Voltar
            </button>
            <span class="hero-label">JORNADA</span>
            <div class="hero-number">${item.num}</div>
            <h1 class="hero-title">${tituloHero}</h1>
        </div>
        <div class="reading-sheet animate-fade-in">
            <div class="duration-badge-box">
                <i class="ph-fill ph-calendar-blank"></i>
                <span>${humanDuration}</span>
            </div>
            ${introExplanation}
            ${cardsHTML}
            <div style="height: 80px;"></div>
        </div>
    </div>`;
};

/**
 * 9. FLUXO ESPECIAL: AMOR (SINASTRIA - DESIGN PREMIUM)
 */

// 1. O FORMULÁRIO (Visual Limpo e Centralizado)
const ViewAmorForm = () => `
    <div class="view-container animate-fade-in" style="padding: 24px; display: flex; flex-direction: column; min-height: 100vh;">
        
        <button class="btn-back-circle ripple" onclick="voltarSmartGlobal()">
            <i class="ph-bold ph-arrow-left"></i>
        </button>

        <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; max-width: 400px; margin: 0 auto; width: 100%;">
            
            <header style="text-align: center; margin-bottom: 30px;">
                <div class="icon-badge-pulse" style="margin: 0 auto 20px; background: #FFEBEE; color: #D32F2F;">
                    <i class="ph-fill ph-heart"></i>
                </div>
                <h1 class="header-greeting-serif" style="font-size: 2.2rem; margin-bottom: 8px;">Sinastria do Amor</h1>
                <p class="welcome-desc">Descubra a compatibilidade espiritual e os desafios da sua relação.</p>
            </header>

            <div class="premium-card" style="padding: 25px;">
                <div class="input-group-premium">
                    <label class="form-label-premium">Nome da pessoa amada</label>
                    <div class="input-wrapper">
                        <i class="ph-bold ph-heart input-icon" style="color: #EF5350;"></i>
                        <input type="text" id="amorNomePar" class="form-input-premium with-icon" placeholder="Nome dele(a)" required>
                    </div>
                </div>

                <div class="input-group-premium" style="margin-top: 20px;">
                    <label class="form-label-premium">Data de nascimento dele(a)</label>
                    <div class="input-wrapper">
                        <i class="ph-bold ph-calendar-heart input-icon" style="color: #EF5350;"></i>
                        <input type="tel" id="amorDataPar" class="form-input-premium with-icon" placeholder="DD/MM/AAAA" maxlength="10" inputmode="numeric">
                    </div>
                </div>

                <button class="btn-primary-premium ripple" style="margin-top: 30px; background: linear-gradient(135deg, #D32F2F, #C2185B); box-shadow: 0 10px 25px rgba(211, 47, 47, 0.3);" onclick="processarCalculoAmor()">
                    Analisar Compatibilidade <i class="ph-bold ph-sparkle" style="margin-left: 8px;"></i>
                </button>
            </div>

        </div>
    </div>`;

// Lógica de Processamento (Mantida a segurança)
window.processarCalculoAmor = () => {
    const nome = document.getElementById('amorNomePar').value;
    const dataStr = document.getElementById('amorDataPar').value;
    
    if(!nome || dataStr.replace(/\D/g, '').length < 8) return alert(AppTexts.amor.errData);
    if (!AppState.user || !AppState.user.dataNascimento) return alert(AppTexts.amor.errLogin);

    try {
        const nUser = Logic.calcularDestinoAmor(AppState.user.dataNascimento);
        const nPar = Logic.calcularDestinoAmor(dataStr);
        const nRel = Logic.reduzir(nUser + nPar, { allow11: false, allow22: false });

        AppState.runtime.dadosAmor = { 
            nomePar: Utils.escapeHTML(nome), 
            numUser: nUser, 
            numPar: nPar, 
            numRelacao: nRel 
        };
        // Define a aba inicial como 2 (União) ou 0 (Você), conforme preferir. Vamos usar 0.
        AppState.runtime.tabAtiva = 0; 
        navigateTo('amor_resultado');
    } catch (e) {
        alert("Erro ao processar. Verifique a data.");
    }
};

// 2. A TELA DE RESULTADO (Estrutura Editorial + Abas Mágicas)
const ViewAmorResult = () => {
    const d = AppState.runtime.dadosAmor;
    if(!d) return navigateTo('amor_form');
    
    // Usa tabAtiva para controlar qual aba está sendo vista (0, 1, 2, 3)
    const tabIdx = AppState.runtime.tabAtiva !== undefined ? AppState.runtime.tabAtiva : 2; // Padrão: União (2)
    
    const userNome = AppState.user.nome ? AppState.user.nome.split(' ')[0] : "Você";
    const parNome = d.nomePar.split(' ')[0];

    // Título Principal (Nome do Arcano da Relação)
    const tituloRelacao = AppTexts.amor.arquetipos[d.numRelacao] || "União Vibracional";

    return `
    <div class="view-container view-no-padding" style="background: var(--bg-body);">
        
        <div class="hero-header theme-love animate-fade-in">
            <button class="btn-back-white" onclick="navigateTo('amor_form')">
                <i class="ph-bold ph-arrow-left"></i> Nova Consulta
            </button>
            
            <span class="hero-label"><i class="ph-fill ph-heart"></i> RESULTADO</span>
            
            <div class="hero-number-xl">${d.numRelacao}</div>
            
            <h1 class="hero-title">${tituloRelacao}</h1>
            
            <div class="couple-capsule">
                <span>${userNome} (${d.numUser})</span>
                <i class="ph-bold ph-plus couple-divider"></i>
                <span>${parNome} (${d.numPar})</span>
            </div>
        </div>

        <div class="reading-sheet animate-fade-in" style="margin-top: -30px; padding-top: 20px;">
            
            <nav class="tabs-nav-container">
                <div class="tabs-scroll">
                    <button class="tab-pill ${tabIdx === 0 ? 'active' : ''}" onclick="mudarTabAmor(0)">Você</button>
                    <button class="tab-pill ${tabIdx === 1 ? 'active' : ''}" onclick="mudarTabAmor(1)">${parNome}</button>
                    <button class="tab-pill ${tabIdx === 2 ? 'active' : ''}" onclick="mudarTabAmor(2)">União</button>
                    <button class="tab-pill ${tabIdx === 3 ? 'active' : ''}" onclick="mudarTabAmor(3)">Desafios</button>
                </div>
            </nav>
            
            <div id="dynamic-content-area" style="padding-top: 20px;">
                ${renderConteudoAmor(tabIdx, d, userNome, parNome)}
            </div>
            
            <div style="height: 60px;"></div>
        </div>
    </div>`;
};

// 3. RENDERIZADOR DO CONTEÚDO (Texto da Aba) - VERSÃO CORRIGIDA
function renderConteudoAmor(idx, d, userNome, parNome) {
    let titulo, texto, icone, corIcone;

    // Lógica das Abas
    if (idx === 0) { // Você
        titulo = `Sua Energia (${d.numUser})`;
        texto = TextosAmor.voce[d.numUser];
        icone = "ph-user";
        corIcone = "color: #D32F2F; background: #FFEBEE;";
    } else if (idx === 1) { // O Par
        titulo = `Energia de ${parNome} (${d.numPar})`;
        texto = TextosAmor.ele[d.numPar];
        icone = "ph-heart";
        corIcone = "color: #D32F2F; background: #FFEBEE;";
    } else if (idx === 2) { // União
        titulo = "Pontos Fortes da União";
        texto = TextosAmor.forte[d.numRelacao];
        icone = "ph-sparkle";
        corIcone = "color: #C2185B; background: #FCE4EC;";
    } else { // Desafios (idx === 3)
        titulo = "Desafios do Casal";
        texto = TextosAmor.desafio[d.numRelacao];
        icone = "ph-warning-circle";
        corIcone = "color: #E65100; background: #FFF3E0;";
    }

    // --- CORREÇÃO AQUI: Lógica Condicional para a Dica ---
    // Só cria o HTML da caixa se estivermos na aba 3 (Desafios)
    const dicaEspiritualHtml = (idx === 3) ? `
        <div class="didactic-box theme-rose" style="margin-top: 30px; animation: fadeIn 0.5s ease;">
            <p><strong>Dica Espiritual:</strong> Em uma relação, os números não determinam o fim, mas mostram o melhor caminho para caminhar juntos.</p>
        </div>
    ` : ''; // Se não for a aba 3, fica vazio

    // Retorno do HTML
    return `
        <div class="content-section animate-fade-in">
            <div class="section-header">
                <div class="icon-box" style="${corIcone}">
                    <i class="ph-bold ${icone}"></i>
                </div>
                <h3 class="section-title">${titulo}</h3>
            </div>
            <div class="text-body">${texto || "Conteúdo não disponível para esta vibração."}</div>
        </div>
        
        ${dicaEspiritualHtml}
    `;
}

// 4. FUNÇÃO DE TROCA DE ABA CORRIGIDA (Sem resetar navegação)
window.mudarTabAmor = (idx) => {
    // 1. Atualiza o Estado Global
    AppState.runtime.tabAtiva = idx;
    
    // 2. Redesenha a tela mantendo o estado atual
    // (Não usamos navigateTo aqui pois ele reseta a aba para 0)
    renderApp();

    // 3. Efeito Scroll Centralizado (Mágica do movimento)
    setTimeout(() => {
        const activeTab = document.querySelector('.tab-pill.active');
        if (activeTab) {
            activeTab.scrollIntoView({
                behavior: 'smooth',
                inline: 'center',
                block: 'nearest'
            });
        }
    }, 50);
};

/* ============================================================
   VIEW: NUMEROLOGIA DA CASA (INPUTS BLINDADOS)
   ============================================================ */

const ViewNumerologiaCasa = () => {
    return `
    <div id="flow-casa-wrapper">
        
        <div id="step-input" class="step-section active">
            <div class="step-input-container">
                <div style="margin-bottom: 20px;">
                    <button class="btn-back-circle ripple" onclick="navGoTo('dashboard')" style="position:relative; top:0; left:0; border:none; box-shadow:none;">
                        <i class="ph-bold ph-arrow-left"></i>
                    </button>
                </div>
                
                <div style="text-align:center; padding: 20px 0 30px;">
                    <div class="icon-badge-pulse" style="margin: 0 auto 16px;">
                        <i class="ph-fill ph-house-line"></i>
                    </div>
                    <h1 style="font-family:'Playfair Display'; font-size:2rem; color:#1E293B; margin-bottom:10px;">Energia da Casa</h1>
                    <p style="color:#64748B;">Descubra a vibração do seu lar.</p>
                </div>

                <div style="margin-bottom: 20px;">
                    <label style="display:block; color:#334155; font-weight:700; margin-bottom:8px; margin-left:4px;">
                        Qual é o número da sua casa?
                    </label>
                    <div class="casa-input-group-modern">
                        <input type="tel" id="inCasaNum" placeholder="ex: 104" inputmode="numeric" 
                               oninput="this.value = this.value.replace(/[^0-9]/g, '')">
                        <i class="ph-bold ph-hash input-icon"></i>
                    </div>
                </div>

                <div style="margin-bottom: 20px;">
                    <label style="display:block; color:#334155; font-weight:700; margin-bottom:4px; margin-left:4px;">
                        Possui letras?
                    </label>
                    <p style="font-size:0.85rem; color:#64748B; margin-bottom:12px; margin-left:4px;">
                        Apenas escreva se tiver, se não deixe em branco.
                    </p>
                    <div class="casa-input-group-modern">
                        <input type="text" id="inCasaLetra" placeholder="Ex: A, B, C..." maxlength="1" 
                               style="text-transform: uppercase;"
                               oninput="this.value = this.value.replace(/[^a-zA-Z]/g, '').toUpperCase()">
                        <i class="ph-bold ph-text-aa input-icon"></i>
                    </div>
                </div>

                <button onclick="CasaFlow.analisar()" class="btn-ler-energia-modern ripple">
                    Ler Energia <i class="ph-bold ph-book-open"></i>
                </button>
            </div>
        </div>

        <div id="step-reading" class="step-section">
            <div class="hero-header theme-purple animate-fade-in">
                <button class="btn-back-white ripple" onclick="CasaFlow.voltar()">
                    <i class="ph-bold ph-arrow-left"></i> Voltar
                </button>
                <span class="hero-label"><i class="ph-fill ph-house"></i> VIBRAÇÃO DO LAR</span>
                <div class="hero-number animate-pop-in" id="read-num">0</div>
                <h1 class="hero-title" id="read-title">...</h1>
            </div>

            <div class="reading-sheet animate-fade-in">
                <div class="content-section">
                    <div class="section-header">
                        <div class="icon-box"><i class="ph-bold ph-book-open"></i></div>
                        <h3 class="section-title">Análise Energética</h3>
                    </div>
                    <div id="read-content" class="text-body"></div>
                </div>

                <hr style="border: 0; border-top: 1px solid #E2E8F0; margin: 40px 0;">

                <div class="content-section">
                    <div class="section-header">
                        <div class="icon-box"><i class="ph-bold ph-magic-wand"></i></div>
                        <h3 class="section-title">Deseja Harmonizar?</h3>
                    </div>
                    <p style="color: #64748B; font-size: 0.95rem; margin-bottom: 20px;">Escolha um foco para corrigir a vibração:</p>
                    
                    <div class="goal-cards-container">
    <div class="goal-card-modern ripple" onclick="CasaFlow.abrirHarmonizacao('empresarios')">
        <i class="ph-fill ph-briefcase" style="color: #00695C; font-size: 2rem; margin-bottom:10px;"></i>
        <span style="font-weight:700; color:#334155; display:block;">Negócios</span>
        <span style="font-size:0.8rem; color:#64748B; font-weight:400; margin-top:2px;">Indicada para quem trabalha em casa (home office), vende pela internet ou possui comércio. Favorece crescimento, fluxo de vendas e oportunidades financeiras.</span>
    </div>

    <div class="goal-card-modern ripple" onclick="CasaFlow.abrirHarmonizacao('familia')">
        <i class="ph-fill ph-heart" style="color: #AD1457; font-size: 2rem; margin-bottom:10px;"></i>
        <span style="font-weight:700; color:#334155; display:block;">Família</span>
        <span style="font-size:0.8rem; color:#64748B; font-weight:400; margin-top:2px;">Estimula união, paz, equilíbrio emocional e prosperidade dentro do lar, fortalecendo os vínculos e a harmonia entre todos.</span>
    </div>
</div>

        <div id="harmony-layer">
            <div style="padding: 24px;">
                <button class="btn-close-modal ripple" onclick="CasaFlow.fecharHarmonizacao()">
                    <i class="ph-bold ph-x"></i>
                </button>
                
                <div class="section-header" style="margin-top: 40px;">
                    <div class="icon-box" style="background: #F3E5F5; color: #7B1FA2;"><i class="ph-bold ph-yin-yang"></i></div>
                    <h3 class="section-title" id="harm-title" style="font-size: 1.5rem;">Harmonização</h3>
                </div>
                
                <p id="harm-desc" style="color:#64748B; margin-bottom:30px;">...</p>

                <h4 style="font-size:0.75rem; text-transform:uppercase; color:#94A3B8; letter-spacing:1px; margin-bottom:15px; font-weight:800;">Energias recomendadas – clique na opção desejada</h4>
                
                <div id="harm-options-list" style="display:flex; flex-direction:column; gap:12px;"></div>

                <div id="harm-final-result" class="step-section" style="display:none;">
                    <h3 style="color:#166534; margin:0 0 10px 0; font-size: 1.3rem; font-weight:700; font-family: var(--font-serif);">Sua Correção</h3>
                    <p style="font-size:0.95rem; color:#15803D; margin-bottom:5px; line-height: 1.5;">
                        Para levar sua casa <strong id="curr-house-ref">X</strong> para a energia <strong id="target-house-ref">Y</strong>:
                    </p>
                    
                    <div class="correction-cards-wrapper">
                        <div class="result-card-white">
                            <span class="result-card-label">USE A LETRA</span>
                            <div id="res-letter" class="result-card-value">-</div>
                        </div>
                        <div class="result-separator-ou">OU</div>
                        <div class="result-card-white">
                            <span class="result-card-label">ADICIONE</span>
                            <div id="res-target-num" class="result-card-value">-</div>
                        </div>
                    </div>
                </div>

                <div id="harm-visuals" class="step-section" style="display:none; margin-top: 40px;">
                    <h4 style="font-size:1.1rem; font-weight:700; color:#1E293B; margin-bottom:8px;">Como aplicar na prática</h4>
                    <p class="harm-subtitle"><strong>Você terá duas opções de harmonização:</strong> aplicar no portão ou muro da rua, ou na porta de entrada da sala. Veja abaixo as opções,<strong> escolha apenas uma e aplique.</strong></p>
                    
                    <div class="example-block">
                        <div class="example-img-wrapper">
                            <img src="assets/img/casa-letra.png" alt="Exemplo com Letra">
                        </div>
                        <div class="example-caption">
                            <strong>Opção 1</strong>
                            <p id="txt-harm-opt1">...</p>
                        </div>
                    </div>

                    <div class="example-block" style="margin-top: 20px;">
                        <div class="example-img-wrapper">
                            <img src="assets/img/casa-numero.png" alt="Exemplo com Número">
                        </div>
                        <div class="example-caption">
                            <strong>Opção 2</strong>
                            <p id="txt-harm-opt2">...</p>
                        </div>
                    </div>
                    
                    <button class="btn-primary-premium ripple" onclick="CasaFlow.concluir()" style="margin-top: 40px; background: #1E293B;">
    Concluir Harmonização
</button>
                </div>
                
                <div style="height:100px;"></div>
            </div>
        </div>
    </div>`;
};

// ============================================================
// CONTROLADOR
// ============================================================
window.CasaFlow = {
    dados: { num: 0 },

    analisar: () => {
        const nInput = document.getElementById('inCasaNum').value;
        const lInput = document.getElementById('inCasaLetra').value;
        if(!nInput) return alert("Por favor, digite o número da casa.");

        const soma = Logic.calcularCasa(nInput, lInput);
        CasaFlow.dados.num = soma;

        const info = (typeof TextosCasa !== 'undefined' && TextosCasa.analises[soma]) 
            ? TextosCasa.analises[soma] 
            : { titulo: `Vibração ${soma}`, texto: "<p>Texto não encontrado.</p>" };

        document.getElementById('read-num').innerText = soma;
        document.getElementById('read-title').innerText = info.titulo;
        document.getElementById('read-content').innerHTML = info.texto;

        document.getElementById('step-input').classList.remove('active');
        document.getElementById('step-input').style.display = 'none';
        
        const stepReading = document.getElementById('step-reading');
        stepReading.style.display = 'block';
        setTimeout(() => stepReading.classList.add('active'), 10);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    voltar: () => {
        const stepReading = document.getElementById('step-reading');
        stepReading.classList.remove('active');
        setTimeout(() => stepReading.style.display = 'none', 300);

        const stepInput = document.getElementById('step-input');
        stepInput.style.display = 'block';
        setTimeout(() => stepInput.classList.add('active'), 10);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    abrirHarmonizacao: (tipo) => {
        const layer = document.getElementById('harmony-layer');
        if(!layer) return;

        let titulo, desc, opcoes;

        if(tipo === 'empresarios') {
            titulo = "Energia para Negócios";
            desc = "Vibrações que atraem prosperidade, movimento e liderança.";
            opcoes = [
                { num: 3, titulo: "Expansão", desc: "Potencializa vendas e oportunidades através da comunicação e da criatividade. Ideal para quem se expõe na internet, compartilha ideias, participa de reuniões ou trabalha com artes e comunicação.<br><br> Estimula a expressão pessoal e o destaque do seu ponto de vista, ajudando a transformar ideias em resultados." },
                { num: 5, titulo: "Movimento", desc: "Indicada para quem precisa de ação constante: vender pela internet, conquistar novos clientes ou fechar contratos. Favorece fluxo de pessoas, novos negócios e expansão da carteira de clientes.<br><br> Ideal para quem trabalha de forma dinâmica e busca crescimento através de movimento e oportunidades contínuas." },
                { num: 8, titulo: "Poder", desc: "Resultado da soma do 3 + 5, combina comunicação criativa e movimento constante. Estimula vendas que não podem parar, reuniões frequentes e atendimento a clientes ao longo do dia.<br><br> É a melhor opção para quem precisa de fluxo intenso e resultados rápidos, especialmente trabalhando de casa ou com negócio próprio." }
            ];
        } else {
            titulo = "Energia para Família";
            desc = "Vibrações que trazem paz, união e conforto emocional.";
            opcoes = [
                { 
                    num: 2, 
                    titulo: "União", 
                    desc: "É indicada para recém-casados e famílias em fase de adaptação. Potencializa a união, a paz e a harmonia entre todos, favorecendo o diálogo, o entendimento mútuo e decisões tomadas em conjunto.<br><br> Ajuda a criar um ambiente equilibrado, sensível e acolhedor para fortalecer os vínculos familiares." 
                },
                { 
                    num: 6, 
                    titulo: "Harmonia", 
                    desc: "É indicada para quem gosta de receber a família inteira e manter a casa sempre cheia. Essa vibração estimula convivência constante, acolhimento, alegria e cuidado com todos que entram no lar.<br><br> Favorece reuniões familiares, celebrações e um ambiente caloroso, onde todos se sentem pertencentes e bem-vindos." 
                }
            ];
        }

        document.getElementById('harm-title').innerText = titulo;
        document.getElementById('harm-desc').innerText = desc;

        const list = document.getElementById('harm-options-list');

        // Remove título antigo se existir para não duplicar
        const tituloAntigo = document.querySelector('#harmony-layer h4');
        if(tituloAntigo) tituloAntigo.style.display = 'none';

        // --- GERA O CABEÇALHO DIFERENCIADO ---
        list.innerHTML = `
            <div class="harm-header-wrapper">
                <h2 class="harm-main-title">Energias Recomendadas</h2>
                
                <div class="harm-instruction-pill">
                    <i class="ph-fill ph-hand-tap"></i>
                    Toque na opção para ver a correção
                </div>
            </div>
        ` + opcoes.map(op => `
            <div class="energy-option-card ripple" onclick="CasaFlow.calcularHarmonia(${op.num}, this)" style="display:flex; align-items:center; justify-content:space-between; padding:20px;">
                
                <div style="flex:1; padding-right:10px;">
                    <strong style="display:block; font-size:1.1rem; color:#1E293B; margin-bottom:4px;">Casa ${op.num}: ${op.titulo}</strong>
                    <span style="font-size:0.9rem; color:#64748B; line-height:1.5; display:block;">${op.desc}</span>
                </div>

                <i class="ph-bold ph-caret-right arrow-call-to-action"></i>
            </div>
        `).join('');

        document.getElementById('harm-final-result').style.display = 'none';
        document.getElementById('harm-visuals').style.display = 'none';
        
        layer.classList.add('active');
    },

    // 1. BOTÃO DO TOPO (Seta/X): Volta para a Tela de Explicação (Cards)
    fecharHarmonizacao: () => {
        // Remove a camada da frente
        document.getElementById('harmony-layer').classList.remove('active');
        
        // TRAVA DE SEGURANÇA: Garante que a tela de trás (Explicação) continue lá
        const stepReading = document.getElementById('step-reading');
        stepReading.style.display = 'block'; 
        stepReading.classList.add('active'); 
    },

    // 2. BOTÃO FINAL: Vai para o Dashboard
    concluir: () => {
        // 1. Limpa todas as telas da casa (reseta o estado)
        document.getElementById('harmony-layer').classList.remove('active');
        document.getElementById('step-reading').classList.remove('active');
        document.getElementById('step-input').classList.remove('active');
        
        // 2. Manda para o Dashboard
        if (typeof navGoTo === 'function') {
            navGoTo('dashboard');
        } else {
            // Fallback caso navGoTo não exista
            window.location.reload(); 
        }
    },

    calcularHarmonia: (alvo, el) => {
        // Feedback visual na lista
        document.querySelectorAll('.energy-option-card').forEach(c => c.style.borderColor = '#F1F5F9');
        el.style.borderColor = '#3949AB';

        const atual = CasaFlow.dados.num;
        // Logic.calcularHarmonizacao retorna o valor que FALTA (a diferença)
        const resultado = Logic.calcularHarmonizacao(atual, alvo);

        if (resultado) {
            document.getElementById('curr-house-ref').innerText = atual;
            document.getElementById('target-house-ref').innerText = alvo;
            
            // OPÇÃO 1 (LETRA): Baseada na SOMA (Usa a diferença calculada)
            // Ex: Casa 7 p/ 3 -> Precisa de 5 -> Letra E (Valor 5)
            const letraPrincipal = resultado.letras[0]; 
            
            // OPÇÃO 2 (NÚMERO): Baseada na SUBSTITUIÇÃO (Usa o Alvo direto)
            // Ex: Quer energia 3? Cole o número 3 na porta.
            const numParaColar = alvo; 

            // Preenche os Cards do Resultado
            document.getElementById('res-letter').innerText = letraPrincipal;
            document.getElementById('res-target-num').innerText = numParaColar; // <--- CORRIGIDO AQUI

            // --- INJEÇÃO DOS TEXTOS DINÂMICOS ---
            
            // Texto da Opção 1 (Letra) - Mantém lógica de soma
            const txtOpt1 = document.getElementById('txt-harm-opt1');
            txtOpt1.innerHTML = `Escreva a letra <span class="highlight-value">${letraPrincipal}</span> do lado direito, bem ao lado do número existente no portão ou no muro.<br><br> Pode ser em uma placa, feito a lápis, giz ou da forma que você preferir. Isso fará com que a casa passe a vibrar na energia do número <span class="highlight-value">${alvo}</span>.`;

            // Texto da Opção 2 (Número) - Corrige para usar o ALVO
            const txtOpt2 = document.getElementById('txt-harm-opt2');
            txtOpt2.innerHTML = `Coloque o número <span class="highlight-value">${numParaColar}</span> diretamente na porta de entrada, do lado de fora da casa (sala, cozinha, etc.), no local por onde você e sua família acessam o ambiente da casa.<br><br> Não se preocupe com o número do portão ou do muro: a partir de agora, o que rege a energia é o número mais próximo da família.`;

            // Mostra os containers
            const resDiv = document.getElementById('harm-final-result');
            const visDiv = document.getElementById('harm-visuals');
            
            resDiv.style.display = 'block';
            visDiv.style.display = 'block';
            
            setTimeout(() => {
                resDiv.classList.add('active');
                visDiv.classList.add('active');
                resDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 100);
        } else {
            alert("Cálculo indisponível.");
        }
    }
};

/**
 * 11. FLUXO ESPECIAL: HORAS IGUAIS (FINALIZADO E FUNCIONAL)
 */

// 1. TELA DE LISTAGEM (O DIRETÓRIO)
const ViewHorasLista = () => {
    // Pega a aba atual ou define 'iguais' como padrão
    const tab = AppState.runtime.tabHoras || 'iguais';
    
    return `
    <div class="view-container view-no-padding" style="background: var(--bg-body);">
        <div class="hero-header theme-purple animate-fade-in">
            <button class="btn-back-white" onclick="navigateTo('dashboard')">
                <i class="ph-bold ph-arrow-left"></i> Voltar
            </button>
            <span class="hero-label" style="margin-top: 16px; display: inline-block;"><i class="ph-fill ph-hourglass-high"></i> SINAIS DO TEMPO</span>
            <h1 class="hero-title">Sincronicidade</h1>
            <p class="hero-subtitle">Escolha o sinal que o universo te enviou hoje</p>
        </div>

        <div class="reading-sheet animate-fade-in" style="margin-top: -30px; padding-top: 20px;">
            <nav class="tabs-nav-container">
                <div class="tabs-scroll">
                    <button class="tab-pill ${tab === 'iguais' ? 'active' : ''}" onclick="mudarTabHoras('iguais')">Horas Iguais</button>
                    <button class="tab-pill ${tab === 'espelhadas' ? 'active' : ''}" onclick="mudarTabHoras('espelhadas')">Horas Espelho</button>
                    <button class="tab-pill ${tab === '7dias' ? 'active' : ''}" onclick="mudarTabHoras('7dias')">Desafio 7 Dias</button>
                </div>
            </nav>
            
            <div id="dynamic-content-area" style="padding-top: 20px;">
                ${renderConteudoHoras(tab)}
            </div>
            
            <div style="height: 80px;"></div>
        </div>
    </div>`;
};

// 2. RENDERIZADOR DO CONTEÚDO (GRID E LISTAS)
function renderConteudoHoras(tab) {
    // A. Desafio de 7 Dias
    if (tab === '7dias') {
        // Proteção para não quebrar se os dados não existirem
        const desafios = (typeof DadosHoras !== 'undefined' && DadosHoras.desafio7Dias) ? DadosHoras.desafio7Dias : [];
        
        if (desafios.length === 0) return '<p class="msg-empty">Conteúdo do desafio em breve.</p>';

        return `
        <div class="list-challenges" style="padding-bottom: 40px;">
            ${desafios.map(d => `
                <div class="challenge-card ripple">
                    <div class="challenge-header">
                        <div class="day-badge">Dia ${d.dia}</div>
                        <h4 class="challenge-title">${d.tema}</h4>
                    </div>
                    <p class="challenge-desc" style="margin-bottom: 0;">${d.exercicio}</p>
                    </div>
            `).join('')}
        </div>`;
    }

    // B. Grids de Horas (Iguais ou Espelhadas)
    const categoria = tab === 'iguais' ? 'iguais' : 'espelhadas';
    
    // Verifica se DadosHoras existe antes de tentar acessar
    if (typeof DadosHoras === 'undefined' || !DadosHoras[categoria]) {
        return '<p class="msg-empty">Carregando horários...</p>';
    }

    const dadosCategoria = DadosHoras[categoria];
    const listaHoras = Object.keys(dadosCategoria); 
    
    return `
        <div class="grid-time-chips">
            ${listaHoras.map(h => `
                <button class="time-chip ripple" onclick="abrirDetalheHora('${categoria}', '${h}')">
                    <span class="time-value">${h}</span>
                    <i class="ph-bold ph-caret-right time-icon"></i>
                </button>
            `).join('')}
        </div>`;
}

// 3. TELA DE DETALHE DA HORA (FORMATO EDITORIAL)
const ViewHoraDetalhe = () => {
    const h = AppState.runtime.horaAtiva;
    if(!h) return navigateTo('horas_lista');
    
    const categoria = h.tipo === 'iguais' ? DadosHoras.iguais : DadosHoras.espelhadas;
    const info = categoria ? categoria[h.valor] : null;

    if(!info) return navigateTo('horas_lista');

    // Mapeamento seguro para evitar erro se faltar campo
    const titulo = info.titulo || "Mensagem do Universo";
    const significado = info.significado || info.texto || "";
    const orientacao = info.orientacao || "";
    const versiculo = info.versiculo || "";

    return `
    <div class="view-container view-no-padding" style="background: var(--bg-body);">
        
        <div class="hero-header theme-purple animate-fade-in">
            <button class="btn-back-white" onclick="navigateTo('horas_lista')">
                <i class="ph-bold ph-arrow-left"></i> Voltar
            </button>
            <span class="hero-label"><i class="ph-fill ph-sparkle"></i> MENSAGEM DO UNIVERSO</span>
            
            <div class="hero-number-xl" style="font-family: var(--font-serif); letter-spacing: 2px;">${h.valor}</div>
            
            <h1 class="hero-title">${titulo}</h1>
        </div>
        
        <div class="reading-sheet animate-fade-in">
            
            ${info.intro ? `
            <div class="content-section">
                <div class="text-body" style="font-size: 1.1rem; color: var(--c-primary); font-weight: 500;">
                    ${info.intro}
                </div>
            </div>` : ''}
            
            <div class="content-section">
                <div class="section-header">
                    <div class="icon-box"><i class="ph-bold ph-lightning"></i></div>
                    <h3 class="section-title">O Significado</h3>
                </div>
                <div class="text-body">${significado}</div>
            </div>

            ${orientacao ? `
            <div class="didactic-box theme-purple">
                <h4 style="margin-bottom: 8px; color: #6A1B9A; display:flex; align-items:center; gap:8px;">
                    <i class="ph-fill ph-compass"></i> Conselho
                </h4>
                <p>${orientacao}</p>
            </div>` : ''}

            ${versiculo ? `
            <div class="content-section" style="margin-top: 30px;">
                <div class="section-header">
                    <div class="icon-box"><i class="ph-bold ph-book-open"></i></div>
                    <h3 class="section-title">Direção Divina</h3>
                </div>
                <div class="text-body" style="font-family: var(--font-serif); font-style: italic; border-left: 3px solid #E1BEE7; padding-left: 20px; color: #4A148C;">
                    "${versiculo}"
                </div>
            </div>` : ''}

            ${info.topicos ? `
            <div class="content-section">
                <div class="section-header">
                    <div class="icon-box"><i class="ph-bold ph-list-checks"></i></div>
                    <h3 class="section-title">O que fazer?</h3>
                </div>
                <ul class="list-topics">
                    ${info.topicos.map(t => `
                        <li><i class="ph-bold ph-check-circle icon-check"></i> <span>${t}</span></li>
                    `).join('')}
                </ul>
            </div>` : ''}

            <div style="height: 60px;"></div>
        </div>
    </div>`;
};

// 3. FUNÇÃO INTELIGENTE: TROCA ABA + SCROLL MÁGICO
window.mudarTabHoras = (tabName) => { 
    // 1. Atualiza o estado
    AppState.runtime.tabHoras = tabName; 
    
    // 2. CORREÇÃO CRÍTICA: Usa navigateTo em vez de renderApp
    // Isso garante que o app sabe que estamos na tela 'horas_lista' e carrega o conteúdo certo
    navigateTo('horas_lista');

    // 3. A MÁGICA DO MOVIMENTO
    setTimeout(() => {
        const activeTab = document.querySelector('.tab-pill.active');
        // Comando nativo para rolar o botão ativo para o centro da tela
        if (activeTab) {
            activeTab.scrollIntoView({
                behavior: 'smooth',
                inline: 'center',
                block: 'nearest'
            });
        }
    }, 50); // Delay curto para o navegador desenhar a tela antes de rolar
};

window.abrirDetalheHora = (tipo, valor) => { 
    AppState.runtime.horaAtiva = { tipo, valor }; 
    navigateTo('hora_detalhe'); 
};

/**
 * 12. BINDINGS E EVENTOS
 */
function bindForm() {
    const input = document.getElementById('inputDataFormatted');

    // --- MUDANÇA AQUI: Lógica de Máscara para Digitação Livre ---
    if (input) {
        input.addEventListener('input', (e) => {
            // Remove tudo que não for número
            let v = e.target.value.replace(/\D/g, '');
            
            // Adiciona a barra depois do dia (ex: 29 virou 29/)
            if (v.length > 2) v = v.replace(/^(\d{2})(\d)/, '$1/$2');
            
            // Adiciona a barra depois do mês (ex: 29/01 virou 29/01/)
            if (v.length > 5) v = v.replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3');
            
            // Devolve o valor formatado para o campo
            e.target.value = v;
        });
    }

    const form = document.getElementById('userForm');
    if(form) form.addEventListener('submit', (e) => {
        e.preventDefault();
        const nome = document.getElementById('inputNome').value;
        const dataBr = input.value;

        // Validação simples: precisa ter 10 caracteres (DD/MM/AAAA)
        if(nome && dataBr.length === 10) {
            const [d, m, a] = dataBr.split('/');
            const iso = `${a}-${m}-${d}`;
            
            updateState({ user: { nome, dataNascimento: iso } });
            navigateTo('loading');
            
            // Simulação de cálculo ou uso da Lógica real
            setTimeout(() => { 
                if (typeof Logic !== 'undefined') {
                    // Se o motor Logic existir, usa ele
                    AppState.user.ciclos = Logic.calcular(iso);
                } else {
                    // Fallback (Simulação) para não quebrar se Logic falhar
                    const calculoSimulado = { 
                        dia: parseInt(d) > 9 ? 1 : parseInt(d), 
                        mes: parseInt(m), 
                        ano: 1, 
                        jornadaVida: { 
                            ciclosVida: [{num:1, inicio:1990, fim:2018}, {num:2, inicio:2019, fim:2045}, {num:3, inicio:2046, fim:9999}], 
                            desafios: [{num:1}, {num:2}, {num:3}], 
                            momentos: [{num:1, inicio:1990, fim:2010}, {num:2, inicio:2011, fim:2030}, {num:3, inicio:2031, fim:2050}, {num:4, inicio:2051, fim:9999}] 
                        }, 
                        extras: { numerosSorte: [1, 3, 5], diasFavoraveis: [2, 11, 20] }, 
                        identidade: 1 
                    };
                    AppState.user.ciclos = calculoSimulado; 
                }
                navigateTo('dashboard'); 
            }, 3000);
        } else {
            alert("Por favor, preencha a data completa (Dia/Mês/Ano).");
        }
    });
}

function bindAmorForm() {
    const el = document.getElementById('amorDataPar');
    // Atualizei aqui também para seguir o mesmo padrão suave de digitação
    if(el) el.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '');
        if (v.length > 2) v = v.replace(/^(\d{2})(\d)/, '$1/$2');
        if (v.length > 5) v = v.replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3');
        e.target.value = v;
    });
}

/**
 * 13. UI COMPONENTS
 */
const RenderAppMenu = () => {
    if (document.getElementById('app-nav-bar')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="app-nav-bar" class="app-bottom-nav">
            ${AppTexts.menu.map(m => `
                <button class="nav-btn ${AppState.runtime.tabDashboard === m.id || AppState.runtime.viewAtual === m.id ? 'active' : ''}" onclick="navGoTo('${m.id}')">
                    ${m.icon}<span>${m.label}</span>
                </button>`).join('')}
        </div>`);
};

const RemoveAppMenu = () => { 
    const menu = document.getElementById('app-nav-bar'); 
    if (menu) menu.remove(); 
};

function renderProgressBar() {
    const bar = document.getElementById('life-progress-bar');
    if(!bar || !AppState.user.ciclos) return;
    const j = AppState.user.ciclos.jornadaVida;
    if(!j || !j.ciclosVida) return;
    
    const hoje = new Date().getFullYear();
    // Proteção contra dados indefinidos
    const inicio = j.ciclosVida[0] ? j.ciclosVida[0].inicio : 2000;
    const fim = j.ciclosVida[2] ? j.ciclosVida[2].inicio : 2080;
    
    const total = (fim - inicio) + 20;
    const prog = ((hoje - inicio) / total) * 100;
    bar.style.width = `${Math.min(Math.max(prog, 5), 100)}%`;
}

window.addEventListener('DOMContentLoaded', renderApp);