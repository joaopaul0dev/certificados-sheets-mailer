# Automação de certificados eSTEAMuLab

Projeto desenvolvido pra automatizar o envio de certificação das oficians do laboratorio EsteamuLab, anteriomente feito manual,  Google Apps Script que organiza inscrições no Google Sheets, gera certificados em PDF a partir de um modelo do Google Slides e envia cada certificado por e-mail. A automação é controlada por um painel lateral aberto diretamente na planilha.

## Visão geral

Na planilha, o menu **Esteamulab** abre o painel de controle. Nele, a equipe escolhe ou cadastra uma oficina, aplica a oficina aos registros ainda sem atribuição e inicia o envio dos certificados.

![Planilha de inscrições com o painel de controle](./docs/planilha.png)

*Planilha de inscrições e painel lateral da automação.*

![Cadastro de oficinas no painel](./docs/cadastro.png)

*Aba de oficinas cadastradas e opções para gerenciá-las pelo painel.*

## Como a automação funciona

O projeto combina os serviços do Google Workspace:

1. **Google Sheets** armazena as inscrições e os status de processamento.
2. **Google Apps Script** adiciona o menu personalizado, exibe o painel e executa as regras de negócio.
3. **Google Slides** fornece o modelo usado para cada certificado.
4. **Google Drive** recebe os PDFs gerados; uma cópia temporária do modelo é descartada após a conversão.
5. **Gmail** envia o PDF como anexo para o endereço registrado na planilha.

O painel chama as funções do Apps Script por meio de `google.script.run`. O script processa os registros da aba ativa, atualiza os status na planilha e devolve o resultado para o painel.

### Etapas do processamento

- **Cadastro de oficinas:** oficinas são armazenadas na aba **Parâmetros**, criada automaticamente quando necessário. O painel permite adicionar e remover opções.
- **Aplicação em lote:** a oficina escolhida é atribuída apenas às linhas cuja coluna **Oficina** esteja vazia. Modalidades que contêm “visita” recebem a oficina `Visita Técnica` e o status `Apenas Visita (Sem certificado)`.
- **Elegibilidade para envio:** são considerados os registros da oficina selecionada cujo status esteja vazio ou contenha `pendente`. Registros de visita técnica são ignorados.
- **Geração do certificado:** nomes, CPF e data são formatados; os marcadores do modelo de Slides são substituídos; o arquivo é convertido em PDF e salvo na pasta configurada.
- **Envio e resultado:** o PDF é enviado individualmente por e-mail. A coluna **Status** recebe `Enviado (data)` em caso de sucesso ou `Erro: ...` se houver falha no processamento daquela linha.

## Estrutura dos arquivos

| Arquivo | Descrição |
| --- | --- |
| [`código.gs`](./c%C3%B3digo.gs) | Menu, painel, cadastro de oficinas, regras de processamento e envio |
| [`painel.html`](./painel.html) | Interface lateral para selecionar oficinas e executar a automação |
| [`docs/planilha.png`](./docs/planilha.png) | Captura da planilha de inscrições com o painel |
| [`docs/cadastro.png`](./docs/cadastro.png) | Captura do gerenciamento de oficinas |

## Configuração da planilha

Execute a automação na aba que contém as inscrições. A primeira linha deve conter os cabeçalhos e os dados começam na linha 2. O script utiliza estas colunas:

| Coluna | Campo | Uso |
| --- | --- | --- |
| A | Data | Data usada no certificado |
| B | Nome | Nome do participante ou ministrante |
| C | CPF | CPF impresso no certificado |
| D | Modalidade | Identifica participantes, ministrantes e visitas |
| E | E-mail | Destinatário do certificado |
| G | Status | Resultado ou situação do registro |
| H | Oficina | Oficina atribuída à inscrição |

A coluna F não é utilizada pelo script. A aba **Parâmetros** guarda a lista de oficinas, começando em `A2`, com o cabeçalho `Oficinas Cadastradas` em `A1`.

As modalidades são verificadas sem diferenciar maiúsculas de minúsculas:

- Contém `visita`: não recebe certificado.
- Contém `ministrante` ou `formador`: o papel no certificado é `Ministrante`.
- Contém `ouvinte` ou `aluno`: o papel no certificado é `Participante`.
- Outros valores são usados como papel sem normalização.

## Preparar os arquivos do Google

Antes de instalar o script:

1. Crie uma planilha Google Sheets com as colunas indicadas acima.
2. Crie um modelo de certificado no Google Slides. Inclua nele estes marcadores, escritos exatamente assim:

   ```text
   {{NOME}}
   {{CPF}}
   {{OFICINA}}
   {{DATA}}
   {{PAPEL}}
   ```

3. Crie no Google Drive uma pasta para os certificados em PDF.
4. Copie os IDs do modelo do Slides e da pasta do Drive. O ID aparece na URL do respectivo arquivo.

## Instalar o Google Apps Script

1. Na planilha, acesse **Extensões → Apps Script**.
2. Cole o conteúdo de [`código.gs`](./c%C3%B3digo.gs) no arquivo de script.
3. No objeto `CONFIG`, informe o ID do modelo de Slides em `TEMPLATE_SLIDE_ID` e o ID da pasta em `PASTA_DESTINO_ID`.
4. Crie um arquivo HTML chamado `painel` e cole nele o conteúdo de [`painel.html`](./painel.html).
5. Salve o projeto e volte à planilha. Recarregue-a para o menu **Esteamulab** aparecer.
6. Abra **Esteamulab → Abrir Painel de Controle**. Na primeira execução, autorize o acesso solicitado pelo Google para planilha, Slides, Drive e envio de e-mails.

## Operação

1. Abra a aba de inscrições que deseja processar.
2. No menu **Esteamulab**, abra o painel de controle.
3. Selecione uma oficina. Use **Gerenciar** para cadastrar uma oficina que ainda não esteja na lista.
4. Clique em **1. Aplicar a todos** para preencher a oficina nas linhas ainda sem atribuição.
5. Revise os dados de inscrição, principalmente nome, CPF, modalidade e e-mail.
6. Clique em **2. Gerar e Enviar** e confirme o envio. A automação processará somente os registros elegíveis da oficina selecionada.
7. Confira a coluna **Status** e a pasta do Drive para verificar os resultados.

Para tentar novamente uma linha com erro, corrija a causa e deixe o status vazio ou altere-o para um valor que contenha `pendente`.

## Erros e observações

- Cada registro é processado individualmente. Uma falha em uma linha é registrada no status e não interrompe o restante do lote.
- Verifique os IDs do modelo e da pasta, os marcadores no Slides, os endereços de e-mail e as permissões concedidas ao Apps Script.
- O processamento usa a **aba ativa** no momento da execução; confirme que a aba correta está aberta antes de iniciar.
- A cópia temporária do Slides é movida para a lixeira após a conversão para PDF.
- Consulte os limites de uso do Apps Script e do Gmail antes de enviar lotes grandes.
- O painel carrega Tailwind CSS e fontes externas; alguns elementos visuais podem depender de acesso à internet.
