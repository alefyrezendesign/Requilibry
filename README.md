# Requilibry · Rotina em família

Aplicativo web familiar para organizar tarefas domésticas, cuidados com a filha, devocional, descanso e trabalho. Frontend HTML/CSS/JavaScript, hospedado na Vercel via GitHub; Firebase Authentication e Firestore para dados compartilhados.

## Uso

- Acessar o aplicativo e entrar com a conta familiar única (e-mail e senha exclusivos do aplicativo).
- No primeiro acesso, usar **Definir ou recuperar senha** para definir a senha definitiva.
- Selecionar a visão Alefy, Medley ou Ambos; mudar quando quiser.
- Consultar Hoje, Semana e Mês, abrir qualquer data, marcar tarefas e indicar as condicionais que não precisam ser feitas.
- A agenda é calculada pelo próprio aplicativo. Os papéis A e B alternam a cada dia.
- A rotina e as marcações são sincronizadas por data no Firestore. Não há cadastro público no aplicativo.

## Infraestrutura

O SDK público está configurado em `config.js`. Nenhuma senha, token administrativo ou chave privada deve ser colocada no repositório público.
O banco utiliza o documento privado `familia/config` com campo string `uid` igual ao UID da conta familiar do Firebase Authentication. O acesso do cliente se limita a essa conta. Regras em `firestore.rules`.

Para manter o custo zero, usar o plano Spark, sem contratar recursos pagos; há cotas do provedor. A hospedagem está vinculada ao GitHub via Vercel. Para testar localmente, servir os arquivos com um servidor HTTP (por exemplo, `python -m http.server 8080`). O acesso local ao banco pode depender das configurações de domínio do Firebase.

## Interface de rotina

A navegação possui as visões Hoje, Semana, Mês e Áreas. Filtros de pessoa, categoria, período e situação não alteram registros. Os detalhes, a conclusão e a dispensa de lembretes condicionais são acessíveis nos cartões. A troca de papéis é registrada no próprio documento daquele dia, na chave `checks.__swap`, sem alterar a alternância dos demais dias. As chaves de tarefas anteriores foram preservadas para manter o histórico.

## Mudanças por data

Em **Hoje**, escolha o dia da agenda e use **Nova tarefa**, **Ausência** ou **Medicamento**. Toque numa tarefa para editar e, se necessário, restaurar a versão da rotina. O café da Maitê fica com uma pessoa, por padrão quem prepara o jantar.

- Em **Ausência**, informe quem sai e o intervalo. Confira a prévia antes de salvar. O outro adulto cobre os cuidados e as tarefas transferíveis naquele período. Os horários pessoais e a limpeza que exigem reorganização ficam sinalizados. Para atravessar a meia-noite, use dois registros, terminando o primeiro às 00h. Toque na faixa de cobertura para ajustar ou cancelar.
- Em **Medicamento**, crie um registro por horário, com responsável e orientação opcional. Confirme a administração informando quem deu e a hora real. Para corrigir uma confirmação, abra o registro, remova a marcação incorreta e registre novamente. A agenda não envia alarmes.
- As exceções ficam em `checks.__plan` e as confirmações de administração em `checks.__given`. Essas alterações precisam de conexão e usam transações no Firestore. Mantenha os dados reais somente no aplicativo autenticado.

