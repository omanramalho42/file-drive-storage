This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
"# file-drive-storage" 
"# file-drive-storage" 

## Assistente de organização e autenticação

- Defina `OPENAI_API_KEY` no ambiente do Next.js. Os modelos padrão são `gpt-4.1-mini` para o plano e `gpt-transcribe` para voz. Para trocar os modelos, use `OPENAI_ORGANIZER_MODEL` e `OPENAI_TRANSCRIPTION_MODEL`.
- No ambiente Convex, defina `TERMS_EDITOR_USER_IDS` com os IDs Clerk autorizados a publicar os termos, separados por vírgula. Essas contas podem publicar versões em **Configurações da conta → Termos de Serviço**. O cadastro usa a versão publicada no próprio app. `TERMS_OF_SERVICE_URL` é uma alternativa opcional quando ainda não há versão interna.
- No Clerk, habilite cadastro com e-mail e senha, verificação de e-mail por código, login com e-mail por código e aceite legal. Use a URL pública do app terminada em `/termos` na configuração Legal do Clerk. O webhook do Clerk continua sincronizando as contas com o Convex. Para permitir editar o nome no perfil, habilite também os campos de nome e sobrenome como opcionais.
- Sincronize o backend Convex com o ambiente em que o Next.js roda. Para desenvolvimento, use `npx convex dev`.

No dashboard, abra **Organizar com IA**, selecione os arquivos e descreva os destinos. Você pode digitar, gravar até 60 segundos ou anexar um áudio de até 4 MB. Confira a transcrição antes de enviar a mensagem. O assistente encaminha o comando de voz à OpenAI e mantém a conversa na sessão do painel. Confira o plano e confirme o envio.

## Links públicos de download

Use **Compartilhar link** no menu de um arquivo ou selecione arquivos na aba **Seus arquivos** para criar um ZIP. O link abre uma página pública sem exigir login. Cada link fica disponível por 7 dias e aceita até 30 arquivos e 96 MB no total. Podem criar links os donos dos arquivos e os administradores do espaço.

Em **Configurações da conta → Links compartilhados**, o dono pode copiar e revogar links e acompanhar o total de downloads por link. A contagem registra transmissões concluídas pelo servidor. Um ZIP conta como um download. O histórico continua disponível após o link expirar ou ser revogado.

Sincronize as funções e o schema no Convex antes de habilitar o compartilhamento. Em ambientes com domínio Convex customizado ou local, defina `NEXT_PUBLIC_CONVEX_SITE_URL` com a URL dos HTTP Actions. Inclua o evento `organizationMembership.deleted` na assinatura do webhook Clerk para atualizar o acesso quando alguém sai de uma organização.
