# Nossa rotina

Aplicativo responsivo para organizar a casa de Alefy, Medley e Maitê, com visão por pessoa, dia, semana e mês. O papel A alterna diariamente a partir de segunda-feira, 21/12/2026. Os horários e tarefas são sugestões de férias; a rotina base fica em `app.js`.

## Experimentar

Publique a pasta como site estático ou execute um servidor local: `python3 -m http.server 8000`, e abra http://localhost:8000. Sem Firebase configurado, as marcações ficam **somente no navegador e aparelho atuais**. Elas não são sincronizadas nem automaticamente transferidas ao entrar na conta. Limpar dados do navegador pode apagá-las.

## Sincronizar com Firebase (plano Spark)

1. Crie um projeto no Firebase e registre um app Web. Crie um banco Cloud Firestore em modo de produção.
2. Em Authentication > Sign-in method, habilite **E-mail/senha**. Em Users, crie uma conta para Alefy e uma para Medley. Não compartilhe senhas no GitHub.
3. Em `config.js`, substitua `null` pelo objeto de configuração do app Web fornecido pelo Firebase. Esta configuração identifica o projeto e não é uma senha; a proteção real depende das regras de acesso.
4. Em `firestore.rules`, substitua os e-mails de exemplo pelos e-mails exatos das duas contas e publique as regras na aba Rules do Firestore. Não deixe regras públicas. Essas regras concedem às duas contas acesso compartilhado à coleção de tarefas de casa.
5. No Authentication > Settings > Authorized domains, confira que o domínio da Vercel está autorizado se usar recursos que exigem domínio autorizado.
6. Entre com sua conta no aplicativo em **Entrar para sincronizar**. Cada pessoa entra com sua própria conta. A escolha Alefy/Medley/Ambos é um filtro, não autenticação.
7. Marque uma tarefa e verifique se aparece na outra conta/aparelho. Os dados na nuvem são separados dos dados que foram marcados no modo local.

A sincronização altera somente o campo da tarefa marcada dentro do documento do dia; marcações diferentes não precisam sobrescrever umas às outras. Se uma gravação falhar, o app informa e é necessário tentar novamente. Conflitos simultâneos na mesma tarefa seguem a última gravação aceita.

## GitHub + Vercel

Crie um repositório no GitHub e envie todos os arquivos desta pasta. Na Vercel, importe o repositório, escolha configuração **Other** e publique sem comando de build; o diretório de saída é a raiz do projeto. Cada push no branch conectado pode gerar um novo deploy. Configure primeiro o Firebase e as regras; não publique senhas ou credenciais de administrador. Se publicar antes, o app abre no modo local.

## Limitações

- O plano gratuito tem cotas e não há garantia de disponibilidade ou uso ilimitado; acompanhe o painel do Firebase.
- Ainda não há edição de tarefas ou horários pela interface, mudança de responsáveis por uma data específica, backup automático, notificações, instalações PWA, previsão confiável de tempo livre ou migração automática do modo local. Ajustes do cronograma são feitos em `app.js`.
- Uma marcação em tarefa compartilhada conta como concluída para ambos. Tarefas apresentadas como 'verificar' não garantem que a limpeza/lavagem foi feita.
- A escala é um guia e não calcula automaticamente carga de trabalho ou horas disponíveis. Dias difíceis e tarefas extras devem ser combinados.
