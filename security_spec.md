# Especificação de Segurança Firestore — Instituto Lumen

## 1. Invariantes de Dados
1. **Identidade e Privilégios (RBAC)**: Um usuário comum jamais pode auto-atribuir `role: "admin"` ao criar ou atualizar `/users/{userId}`. Somente o e-mail de administrador inicial (`rafaelribeirodasilva7@gmail.com`) com `email_verified == true` ou um administrador já existente pode conceder ou manter papel administrativo.
2. **Isolamento de PII**: Coleções com dados pessoais (`users`, `students`, `enrollments`, `payments`, `attendance`) restringem leitura (`get` e `list`) exclusivamente a administradores ou ao próprio titular autenticado com e-mail verificado (`resource.data.email == request.auth.token.email.lower()`).
3. **Integridade Relacional**: Documentos filhos (`classes`, `enrollments`, `materials`, `payments`, `attendance`) exigem que as entidades referenciadas existam no momento da gravação (`exists()` ou `existsAfter()`).
4. **Integridade Temporal**: `createdAt` deve ser exatamente `request.time` na criação e é imutável em atualizações; `updatedAt` deve ser `request.time` em toda criação/atualização.
5. **Restrição Estrita de Campos e Tamanhos**: Todos os documentos validam `keys().hasAll(...)` e `keys().hasOnly(...)`, além de limites explícitos de tamanho em todas as strings e IDs (`^[a-zA-Z0-9_\-]+$`).

## 2. "Dirty Dozen" Payloads (Vetores de Ataque)
1. **Auto-promoção na criação de usuário**: `POST /users/{uid}` com `role: "admin"` por usuário não-admin. -> `PERMISSION_DENIED`
2. **Escalação de privilégio via atualização**: `PATCH /users/{uid}` alterando `role` de `"student"` para `"admin"`. -> `PERMISSION_DENIED`
3. **Leitura irrestrita de lista de alunos**: `LIST /students` sem filtro de e-mail por usuário aluno. -> `PERMISSION_DENIED`
4. **Leitura de pagamento de outro aluno**: `GET /payments/{id}` onde `studentEmail` difere do token verificado. -> `PERMISSION_DENIED`
5. **Shadow Field Injection**: Criação de matrícula com campo extra não declarado `isFreePass: true`. -> `PERMISSION_DENIED`
6. **Spoof de e-mail não verificado**: Requisição com `email == admin` mas `email_verified == false`. -> `PERMISSION_DENIED`
7. **ID Poisoning**: Criação de documento com ID contendo `/` ou >128 caracteres. -> `PERMISSION_DENIED`
8. **Registro órfão**: Criação de turma com `courseId` inexistente. -> `PERMISSION_DENIED`
9. **Falsificação de Timestamp**: Envio de `createdAt` retroativo diferente de `request.time`. -> `PERMISSION_DENIED`
10. **Alteração de campo imutável**: Atualização de `createdAt` ou `uid` em `/users/{uid}`. -> `PERMISSION_DENIED`
11. **Acesso de aluno a templates administrativos**: `GET /whatsappTemplates/{id}` por conta `student`. -> `PERMISSION_DENIED`
12. **DoS por string gigante**: Envio de `observacoes` com 50.000 caracteres em `/students/{id}`. -> `PERMISSION_DENIED`
