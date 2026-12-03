# Ambiente local de homologação

Projeto estático para validar a jornada do cliente e um painel administrativo usando somente dados sintéticos.

## Executar

No PowerShell, dentro desta pasta:

```powershell
./start.ps1
```

Depois abra `http://127.0.0.1:8765/`.

Painel administrativo:

- Usuário: `admin@local.test`
- Senha: `homologacao`

Essas credenciais existem apenas no JavaScript local e não oferecem segurança de produção.

## Limites de segurança

- Não há chave Pix, integração bancária ou cobrança real.
- O QR codifica somente uma mensagem de homologação não financeira.
- Todos os usuários, faturas, pagamentos e eventos são fictícios.
- Configurações e simulações ficam no `localStorage` do navegador.
- O projeto não deve ser publicado como sistema de produção.

## Próxima etapa legítima

Para produção, implemente autenticação no servidor, banco de dados, gestão de segredos e integração com a sandbox oficial do PSP escolhido, em domínio corporativo verificado.
