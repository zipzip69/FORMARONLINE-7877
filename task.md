# FORMARONLINE — execução inicial
- [x] Auditoria pública e leitura V2; não havia projeto anterior para continuar.
- [x] Base Runable inicializada; inspeção da estrutura/ambiente. A credencial provisionada pelo scaffold não foi assumida como a Turso pretendida pela entidade.
- [x] Direção gráfica documentada.
- [x] Esquema, migrações, catálogo e contacto com isolamento explícito de pré-visualização.
- [x] Navegação, páginas e formulário integrado.
- [x] Testes API/browser/compilação e demonstração.
- Próximo marco: validação editorial da primeira ficha e triagem autenticada.
- Fora da fatia: contas, turmas, backoffice, inscrições, cobrança, Moodle, e-mail, domínio e dados reais.

## Revisão «Lago de vidro»
- [x] Identidade visual e movimento reduzido, navegação e estados de formulário.
- [x] Turso de testes marcado e migrado; teste de catálogo e contacto de ponta a ponta; persistência após reinício.
- [x] Limpeza final: 2 ações e 1 contacto no Turso de testes, 3 contactos locais legados. Nenhum dado real nas bases inspecionadas.
- [x] Revisão de conteúdo V2 e testes de acessibilidade, API, integração, regressão e compilação.
- [ ] Antes de produção: instância institucional, validação editorial e de privacidade, triagem autenticada, revisão dos avisos restantes, acessibilidade manual, recuperação e carga.

## Portal institucional — validação apenas em pré-visualização
- [x] Instância Turso de testes da entidade, verificada como distinta e inicialmente vazia; marcador e três migrações aplicados.
- [x] Entrada comum, MFA TOTP por sessão administrativa, áreas separadas e permissões verificadas na API.
- [x] Ensaio HTTPS com dois formandos em turmas distintas, criação e persistência de turmas/matrículas/materiais, verificação de sessão antiga, MFA inválido, logout, e bloqueios 401/403.
- [x] Eliminação delimitada e ausência de linhas nas nove tabelas do portal, contactos, cursos e páginas editoriais. Esquema e marcador mantidos.
- [ ] Sem promoção a produção. Gestão real de contas, recuperação, rever avisos de dependências e operação do LMS ficam fora desta entrega.

## Backoffice — primeira fase aprovada
- CMS por blocos com preview, histórico, menus e catálogo; dados públicos separados de rascunhos.
- Gestão de contas de teste, perfis reutilizáveis, atribuições e exceções por turma, auditoria. Integrar com portal existente.
- Verificar no Turso da entidade e limpar estritamente os dados do ensaio. Não publicar nem ativar produção.
- [x] Migração 0003 aplicada exclusivamente no Turso institucional de testes. Fotografias fictícias convertidas localmente e guardadas na revisão, sem armazenamento externo.
- [x] Ensaio HTTPS `cb251572-aa3f-4088-b6a9-993aa46aa736`: MFA, editor com fotografia/tema/ordem, SEO, rascunhos, versões, menu, catálogo, materiais, formadores, autorização por turma, suspensão e vista do formando. 30 rotas privadas devolveram 401 sem sessão; perfil errado devolveu 403 nas rotas ensaiadas.
- [x] Após o ensaio, 20 tabelas com 0 linhas, tal como na linha de base. Mantidos esquema e marcador. Sem dados reais, contas de demonstração ou publicação em produção.
- [x] Lint, seis testes de regressão e build passaram. Oito páginas públicas e a proteção de `/formadores` verificadas a 390 e 1440 px.
- [ ] Próxima fase: módulos pedagógicos V2 e requisitos operacionais para produção.

## Revisão legal — pré-visualização aprovada em 14-12-2026
- [x] Âmbito e plano aprovados. Primeira captura local e HTTPS: script de estatísticas injetado; nenhuma preferência ou sessão num perfil novo.
- [x] Seis páginas legais permanentes; inventário técnico e preferências locais; script de estatísticas inerte sem alterar o plugin gerido. Contacto por formulário suspenso.
- [x] Relatório com fontes e jurisprudência. Chromium local e HTTPS a 320, 390 e 1440 px; compilação e lint passaram. 30/30 rotas privadas devolveram 401 sem sessão. Sem publicar ou escrever na BD.
- [ ] Antes de produção: validar prestador, responsável e fornecedores, Livro de Reclamações e RAL, certificação por oferta e percurso de inscrição, pagamento e livre resolução.

## Acessos de demonstração — pré-visualização
- [x] A pedido do utilizador, mantêm-se no Turso institucional de testes cinco contas fictícias: Administração com TOTP, dois formandos em turmas distintas e dois formadores com permissões diferentes. Duas turmas e dois materiais fictícios; sem dados reais, publicação ou alterações na aplicação.
- [x] Login, destino, isolamento de turmas, restrições de formadores, MFA e saída confirmados em HTTPS; nenhuma sessão de ensaio ativa. Credenciais e chave TOTP não guardadas no projeto nem publicadas no site.
