# Nossa rotina · Rotina Equilibrada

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
