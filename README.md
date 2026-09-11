# eSTEAMuLab - Automação e Gestão de Certificados

[![Google Apps Script](https://img.shields.io/badge/Google_Apps_Script-4285F4?logo=googleapps&logoColor=white)](https://script.google.com/)
[![Google Sheets](https://img.shields.io/badge/Google_Sheets-34A853?logo=googlesheets&logoColor=white)](https://www.google.com/sheets/about/)
[![Google Slides](https://img.shields.io/badge/Google_Slides-FBBC04?logo=googleslides&logoColor=white)](https://www.google.com/slides/about/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

Automação para administrar inscrições e emitir certificados do eSTEAMuLab diretamente no Google Sheets. A solução valida e organiza os dados dos inscritos, aplica regras de modalidade, preenche um template do Google Slides, converte cada certificado em PDF e realiza o envio individual por e-mail.

## Funcionalidades principais

- **Painel lateral interativo:** interface `Sidebar` integrada à planilha, construída em HTML e Tailwind CSS, com feedback visual de carregamento, sucesso e erro.
- **Cadastro persistente de oficinas:** criação e remoção dinâmica de oficinas na aba **Parâmetros**, sem alterar o código.
- **Aplicação inteligente em lote:** atribui a oficina escolhida aos registros ainda sem oficina; participantes de modalidades que contêm “visita” recebem automaticamente `Visita Técnica` e o status `Apenas Visita (Sem certificado)`.
- **Regras por perfil:** normaliza formador/ministrante como **Ministrante** e ouvinte/aluno como **Participante** no certificado. Registros de visita técnica não geram certificado.
- **Padronização de dados:** capitalização de nomes, formatação de CPF como `000.000.000-00` e conversão da data para formato extenso em português.
- **Emissão e envio individual:** cria cópias temporárias do template no Google Slides, substitui variáveis, gera PDFs na pasta de destino e envia os anexos pelo `GmailApp`.
- **Processamento resiliente:** falhas de uma linha são registradas no status da própria linha, preservando o processamento dos demais registros.

## Tecnologias envolvidas

| Tecnologia | Uso no projeto |
| --- | --- |
| Google Apps Script | Regras de negócio, automação e menu personalizado |
| Google Sheets | Base de participantes, oficinas e acompanhamento de status |
| Google Slides | Template e composição dos certificados |
| GmailApp (serviço Gmail) | Disparo de e-mails HTML com PDF anexado |
| Google Drive | Armazenamento dos PDFs e cópias temporárias |
| HTML5 + Tailwind CSS | Interface lateral de controle |

## Estrutura de dados e configuração da planilha

Execute a automação na aba que contém os participantes. A primeira linha é reservada ao cabeçalho; os dados começam na linha 2. O código utiliza os seguintes índices definidos em `CONFIG.COLUNAS`:

| Coluna | Posição | Finalidade |
| --- | ---: | --- |
| Data | A (1) | Data/hora usada no certificado, convertida para texto por extenso |
| Nome | B (2) | Nome do participante ou ministrante |
| CPF | C (3) | CPF formatado automaticamente |
| Modalidade | D (4) | Define participante, ministrante ou visita técnica |
| E-mail | E (5) | Destinatário do certificado |
| Status | G (7) | Controle de envio, erros e exceção de visita técnica |
| Oficina | H (8) | Oficina atribuída pelo processo em lote |

A aba **Parâmetros** é criada automaticamente na primeira utilização, caso não exista. A célula `A1` recebe o cabeçalho `Oficinas Cadastradas`, e os nomes das oficinas são armazenados a partir de `A2`.

> As modalidades são identificadas por palavras-chave, sem diferenciação entre maiúsculas e minúsculas: `visita`, `ministrante`, `formador`, `ouvinte` e `aluno`.

### Template do certificado

Crie um template no Google Slides com os marcadores abaixo. Eles serão substituídos durante a emissão:

```text
{{NOME}}
{{CPF}}
{{OFICINA}}
{{DATA}}
{{PAPEL}}
```

## Instalação e configuração

1. Crie ou abra a planilha Google Sheets que conterá os dados e estruture a aba de inscrições conforme o mapeamento de colunas acima.
2. Crie o template de certificado no Google Slides e uma pasta no Google Drive para receber os PDFs.
3. Copie os IDs da apresentação e da pasta — são os trechos da URL após `/d/` (Slides) ou `/folders/` (Drive).
4. Na planilha, abra **Extensões → Apps Script**.
5. Adicione o conteúdo de [`código.gs`](./código.gs) a um arquivo de script e informe os IDs no objeto `CONFIG`:

   ```javascript
   TEMPLATE_SLIDE_ID: 'ID_DO_TEMPLATE_DO_GOOGLE_SLIDES',
   PASTA_DESTINO_ID: 'ID_DA_PASTA_DE_DESTINO',
   ```

6. Crie um arquivo HTML chamado `painel` e adicione o conteúdo de [`painel.html`](./painel.html).
7. Salve o projeto, recarregue a planilha e conceda as permissões solicitadas pelo Apps Script para Sheets, Drive, Slides e Gmail.

## Como usar

1. Na planilha, abra o menu **Esteamulab → Abrir Painel de Controle**.
2. No painel, cadastre uma oficina em **Gerenciar**, se ela ainda não estiver disponível, e selecione-a na lista.
3. Clique em **1. Aplicar a todos**. O sistema preencherá a coluna **Oficina** apenas nos registros vazios e marcará as visitas técnicas como não elegíveis a certificado.
4. Revise os dados, especialmente nome, CPF, modalidade e e-mail.
5. Clique em **2. Gerar e Enviar** e confirme a ação. Apenas registros da oficina selecionada com status vazio ou contendo `pendente` são processados.
6. Para cada registro elegível, o PDF é salvo na pasta configurada, enviado como anexo e a coluna **Status** recebe `Enviado (data)`.

## Tratamento de erros e logs

Cada participante é processado em um bloco `try/catch` independente. Caso haja uma falha — por exemplo, e-mail ausente, ID inválido, permissões insuficientes ou problema na geração do PDF — a automação grava `Erro: <mensagem>` na coluna **Status** daquela linha e continua o lote.

Ao final, o painel informa a quantidade de certificados enviados. Registros com status de erro podem ser corrigidos na planilha e reenviados após ajustar o status para vazio ou para um valor que contenha `pendente`.

## Observações operacionais

- As cópias do Google Slides são temporárias e movidas para a lixeira após a conversão em PDF.
- O processamento ocorre na aba que estiver ativa no momento da execução.
- Consulte as cotas diárias do Google Apps Script/Gmail antes de executar grandes lotes de e-mail.
