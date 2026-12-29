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

- Defina `OPENAI_API_KEY` no ambiente do Next.js. Opcionalmente, defina `OPENAI_ORGANIZER_MODEL` para um modelo compatível com Structured Outputs. O padrão é `gpt-4.1-mini`.
- Defina `TERMS_OF_SERVICE_URL` com a URL HTTPS publicada dos termos de serviço.
- No Clerk, habilite cadastro com e-mail e senha, verificação de e-mail por código, login com e-mail por código e aceite legal. Use a mesma URL dos termos na configuração Legal do Clerk. O webhook do Clerk continua sincronizando as contas com o Convex.
- Sincronize o backend Convex com o ambiente em que o Next.js roda. Para desenvolvimento, use `npx convex dev`.

No dashboard, abra **Organizar com IA**, selecione os arquivos e descreva os destinos. Por exemplo, “Coloque todos na pasta Campanha. Se ela não existir, crie a pasta.” Confira o plano e confirme o envio.
