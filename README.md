# FORMARONLINE

Pré-visualização PT-PT. Não publicar nem usar dados pessoais reais. O catálogo não tem ofertas publicadas e o envio de contactos está suspenso enquanto o portal usa o Turso institucional de testes.

## Bases e migrações

O `.env` da raiz é a única origem de configuração. Nunca o partilhar. A porta web é a definida no `__ports.cjs`.

| Modo | Ativação | Migração |
|---|---|---|
| Local | Vite dev, `FORMAR_PREVIEW_LOCAL=1`, `FORMAR_PREVIEW_TURSO=0`; portal indisponível | `bun --env-file=.env packages/web/ops/migrate.ts --local` |
| Turso de testes institucional (ativo) | Vite dev, `FORMAR_PREVIEW_TURSO=1`, `FORMAR_PREVIEW_LOCAL=0`, `FORMAR_INSTITUTION_TEST_ACTIVE=1`; `FORMAR_INSTITUTION_TEST_TURSO_URL` e `FORMAR_INSTITUTION_TEST_TURSO_TOKEN` | `bun --env-file=.env packages/web/ops/migrate.ts --test-remote` |
| Turso de testes provisionado (não ativo) | Mesmo modo Turso dev, sem `FORMAR_INSTITUTION_TEST_ACTIVE=1`; `DATABASE_URL`, `DATABASE_AUTH_TOKEN` e `FORMAR_PREVIEW_TURSO_HOST` | `bun --env-file=.env packages/web/ops/migrate.ts --test-remote` |
| Turso de produção (inativo) | Fora de Vite dev, `FORMAR_REMOTE_READY=1`, `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN`; destino distinto, sem marcador de teste. O portal continua desativado. | `bun --env-file=.env packages/web/ops/migrate.ts --remote` |

O migrador de testes só inicializa uma base vazia. Nos usos seguintes, exige o marcador de teste. O servidor verifica-o antes de usar a ligação. A seleção do Turso institucional de testes rejeita os destinos provisionado e de produção. Não usar `db:push` ou a migração genérica para esta base.

## Área reservada

- `/area-reservada`: uma entrada por e-mail e palavra-passe, sem registo público. Só admite endereços de teste `@formaronline.test`.
- `/administracao`: backoffice com Site público, Contas e perfis, Turmas e Auditoria. Só com sessão que concluiu TOTP. Sessões iniciadas antes da ativação ou promoção não herdam o segundo fator.
- `/formandos`: consultar exclusivamente as turmas e os materiais associados à própria conta.
- `/formadores`: consultar turmas atribuídas e os seus materiais; a lista de formandos e a criação de materiais são permissões configuradas no perfil-base, com exceções por formador em cada turma. O servidor verifica a atribuição e resolve a exceção antes da escrita.

### Administração

- **Site público:** editor de texto, fotografias e destaques, ordem e tema por bloco, metadados SEO, pré-visualização e histórico de páginas. As páginas de origem continuam visíveis até à primeira publicação em teste. A composição por blocos substitui a parte editorial; o catálogo e o formulário mantêm o seu comportamento. Despublicar repõe a página de origem, se existir; arquivar oculta-a. Menu e rodapé, e fichas do catálogo, separam rascunhos de conteúdo disponível.
- **Fotografias:** apenas material fictício. JPEG, PNG e WebP até 8 MB à entrada; o navegador converte para WebP e grava uma versão otimizada na própria revisão, limitada a cerca de 105 KiB por fotografia e 316 KiB no conjunto de imagens. Não é uma biblioteca de ativos nem usa um serviço externo. Uma fotografia de rascunho não é devolvida pelas rotas públicas.
- **Contas, turmas e materiais:** criar formadores e formandos fictícios, suspender/reativar, editar turmas, gerir matrículas e criar/editar/remover materiais de texto. O administrador pode consultar a vista do formando sem assumir a conta. As ações de gestão e publicação ficam registadas na auditoria de teste.

O portal exige `BETTER_AUTH_SECRET`; o endereço HTTPS permitido é `WEBSITE_URL`. `FORMAR_PORTAL_PROXY_HOST` fixa o host interno da pré-visualização gerida quando diferente do endereço público. `FORMAR_PORTAL_LOCAL_ORIGIN`, se usado, deve ser um endereço loopback explícito. Não confiar em hosts ou origens arbitrárias.

### Repetir o ensaio sem deixar registos

Com o servidor em execução (`bun run dev`) e Python com Playwright, Pillow e Chrome instalados:

```sh
bun --env-file=.env packages/web/ops/portal-e2e.ts --run
bun test packages/web/ops/public.test.ts
bun run lint
bun run build
```

O ensaio cria cinco contas fictícias, duas turmas, matrículas, materiais, um perfil-base e conteúdo editorial de teste. Só testa o menu quando ainda não existe uma configuração. Não envia e-mails nem imprime credenciais. A limpeza corre mesmo após falha: identifica os dados pelo UUID da execução, elimina dependências e compara a contagem por tabela antes e depois. Em caso de interrupção abrupta, recuperar pelo UUID **da execução interrompida**: `bun --env-file=.env packages/web/ops/portal-e2e.ts --cleanup UUID`. As migrações e o marcador de teste ficam na base. Não ficam contas de demonstração para entrar depois do ensaio. Deixar pelo menos um minuto entre ensaios consecutivos para não acionar o limite de tentativas de entrada.

Os utilitários anteriores `clean-synthetic.ts` e `verify-turso-preview.ts` destinam-se ao ensaio separado do formulário e catálogo. Não executar ensaios de escrita adicionais na base institucional sem uma limpeza verificada.

## Antes de operar com dados reais

Validar e ativar uma instância de produção separada, aprovar a política de privacidade, criar o processo de convite e recuperação de contas/MFA, centralizar os limites contra abuso, validar cópias de segurança e rever os avisos de dependências e a acessibilidade manual. O ensaio não incluiu envio de e-mails, anexos pedagógicos, pagamentos, certificados, Moodle ou um LMS completo. Não ativar `FORMAR_PUBLIC_CONTACT_READY` nem publicar sem aprovação. `noindex,nofollow` não é controlo de acesso.

## Créditos

[Fotos ilustrativas: Unsplash](https://unsplash.com/photos/siIP3laJx-o) ([licença](https://unsplash.com/license)). DM Sans e Archivo Black: SIL Open Font License; avisos em `packages/web/public/fonts/`. Fotografia e assinatura da pré-visualização não constituem identidade institucional aprovada.

**Logótipos do rodapé:** [IEFP](https://www.iefp.pt/), [DGERT](https://www.dgert.gov.pt/wp-content/uploads/2022/02/cropped-1-logotipo-horizontal-principal.png), [IMT](https://www.imt-ip.pt/wp-content/uploads/2026/10/logo-imt.svg), [ANSR](https://ansr.pt/), [Livro de Reclamações Eletrónico](https://wordpress.org/plugins/nakedcat-logo-livro-reclamacoes/) ([orientações divulgadas pela AMT](https://www.amt-autoridade.pt/media/2053/manual_utilizacao_icone_lre.pdf)), [Livro de Elogios](https://livrodeelogios.com/logo-orange.svg) e [Direção-Geral do Consumidor](https://www.gov.pt/entidades/direcao-geral-do-consumidor). A marca da DGC identifica o portal de destino da ligação RAL. A inclusão de logótipos não indica parceria, certificação ou apoio institucional.
