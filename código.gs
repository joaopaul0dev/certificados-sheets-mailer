const CONFIG = {
  TEMPLATE_SLIDE_ID: '1aW35ccy3Eoftpt82I3gY5JKJol5nnPlClmjCRebwjME',
  PASTA_DESTINO_ID: '104a1m34zowmbDJIUkuBHYmu8vlTYpUhO',
  ASSUNTO_EMAIL: 'Seu Certificado do Esteamulab chegou!',
  
  COLUNAS: {
    DATA: 1,         
    NOME: 2,         
    CPF: 3,          
    MODALIDADE: 4,   
    EMAIL: 5,        
    STATUS: 7,       
    OFICINA: 8       
  }
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Esteamulab').addItem('Abrir Painel de Controle', 'abrirPainel').addToUi();
}

function abrirPainel() {
  const html = HtmlService.createHtmlOutputFromFile('painel').setTitle('Painel Esteamulab').setWidth(300);
  SpreadsheetApp.getUi().showSidebar(html);
}

function garantirAbaConfiguracoes() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  let aba = planilha.getSheetByName("Parâmetros");
  if (!aba) {
    aba = planilha.insertSheet("Parâmetros");
    aba.getRange("A1").setValue("Oficinas Cadastradas").setFontWeight("bold");
  }
  return aba;
}

function obterOficinas() {
  const aba = garantirAbaConfiguracoes();
  const ultimaLinha = aba.getLastRow();
  if (ultimaLinha < 2) return [];
  return aba.getRange(2, 1, ultimaLinha - 1, 1).getValues().flat().filter(String);
}

function adicionarOficina(nome) {
  if (!nome || nome.trim() === "") throw new Error("Nome inválido");
  const aba = garantirAbaConfiguracoes();
  aba.appendRow([nome.trim()]);
  return obterOficinas();
}

function removerOficina(nome) {
  const aba = garantirAbaConfiguracoes();
  const dados = aba.getDataRange().getValues();
  for (let i = 1; i < dados.length; i++) {
    if (dados[i][0] === nome) {
      aba.deleteRow(i + 1);
      break;
    }
  }
  return obterOficinas();
}

function formatarNome(nomeBruto) {
  if (!nomeBruto) return "";
  return String(nomeBruto)
    .toLowerCase()
    .replace(/(?:^|\s)\S/g, function(letra) { return letra.toUpperCase(); })
    .replace(/\b(De|Da|Do|Das|Dos|E)\b/gi, function(prep) { return prep.toLowerCase(); });
}

function formatarCPF(cpfBruto) {
  if (!cpfBruto) return "";
  let cpfLimpo = String(cpfBruto).replace(/\D/g, '');
  cpfLimpo = cpfLimpo.padStart(11, '0');
  return cpfLimpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function formatarDataPorExtenso(dataBruta) {
  if (!dataBruta) return "";
  const d = new Date(dataBruta);
  if (isNaN(d.getTime())) return dataBruta; 
  
  const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return `${d.getDate()} de ${meses[d.getMonth()]} de ${d.getFullYear()}`;
}

function aplicarOficinaEmLote(oficinaSelecionada) {
  if (!oficinaSelecionada) throw new Error("Selecione uma oficina primeiro.");
  const planilha = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const dados = planilha.getDataRange().getValues();
  let atualizados = 0;

  for (let i = 1; i < dados.length; i++) {
    const linha = dados[i];
    const modalidadeOriginal = (linha[CONFIG.COLUNAS.MODALIDADE - 1] || "");
    const modalidade = modalidadeOriginal.toString().toLowerCase();
    const oficinaAtual = linha[CONFIG.COLUNAS.OFICINA - 1];
    
    if (oficinaAtual === "" || oficinaAtual === null) {
      if (modalidade.includes("visita")) {
        planilha.getRange(i + 1, CONFIG.COLUNAS.OFICINA).setValue("Visita Técnica");
        planilha.getRange(i + 1, CONFIG.COLUNAS.STATUS).setValue("Apenas Visita (Sem certificado)");
        atualizados++;
      } else {
        planilha.getRange(i + 1, CONFIG.COLUNAS.OFICINA).setValue(oficinaSelecionada);
        atualizados++;
      }
    }
  }
  return `${atualizados} registros avaliados e atualizados!`;
}

function enviarCertificados(oficinaSelecionada) {
  if (!oficinaSelecionada) throw new Error("Selecione uma oficina primeiro.");
  const planilha = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const dados = planilha.getDataRange().getValues();
  let processados = 0;
  const pastaDestino = DriveApp.getFolderById(CONFIG.PASTA_DESTINO_ID);
  
  for (let i = 1; i < dados.length; i++) {
    const linha = dados[i];
    const dataHora = linha[CONFIG.COLUNAS.DATA - 1];
    const nomeBruto = linha[CONFIG.COLUNAS.NOME - 1];
    const cpfBruto = linha[CONFIG.COLUNAS.CPF - 1];
    const modalidadeOriginal = (linha[CONFIG.COLUNAS.MODALIDADE - 1] || "").toString();
    const modalidade = modalidadeOriginal.toLowerCase();
    const oficina = linha[CONFIG.COLUNAS.OFICINA - 1];
    const email = linha[CONFIG.COLUNAS.EMAIL - 1];
    const status = (linha[CONFIG.COLUNAS.STATUS - 1] || "").toString().toLowerCase();

    if (modalidade.includes("visita")) continue;

    if (oficina === oficinaSelecionada && (status === "" || status.includes("pendente"))) {
      try {
        if (!email) throw new Error("E-mail não preenchido");

        const nome = formatarNome(nomeBruto);
        const cpf = formatarCPF(cpfBruto);
        const dataFormatada = formatarDataPorExtenso(dataHora);
        
        let papelDoCertificado = modalidadeOriginal;
        if (modalidade.includes("ministrante") || modalidade.includes("formador")) {
          papelDoCertificado = "Ministrante";
        } else if (modalidade.includes("ouvinte") || modalidade.includes("aluno")) {
          papelDoCertificado = "Participante";
        }

        const arquivoTemp = DriveApp.getFileById(CONFIG.TEMPLATE_SLIDE_ID).makeCopy(`Temp_${nome}`);
        const apresentacao = SlidesApp.openById(arquivoTemp.getId());
        apresentacao.replaceAllText('{{NOME}}', nome);
        apresentacao.replaceAllText('{{CPF}}', cpf);
        apresentacao.replaceAllText('{{OFICINA}}', oficina);
        apresentacao.replaceAllText('{{DATA}}', dataFormatada);
        apresentacao.replaceAllText('{{PAPEL}}', papelDoCertificado); // Variável final no Slide
        apresentacao.saveAndClose(); 
        
        const pdfBlob = arquivoTemp.getAs(MimeType.PDF);
        const arquivoPdf = pastaDestino.createFile(pdfBlob);
        arquivoPdf.setName(`Certificado - ${nome}.pdf`);
        arquivoTemp.setTrashed(true);
        
        const corpoHtml = `<h3>Olá, ${nome}!</h3><p>Obrigado por atuar como <strong>${papelDoCertificado}</strong> na nossa oficina: <strong>${oficina}</strong>.</p><p>Seu certificado já está disponível e segue em anexo.</p><br><p>Abraços,<br>Equipe Esteamulab</p>`;
        GmailApp.sendEmail(email, CONFIG.ASSUNTO_EMAIL, '', { htmlBody: corpoHtml, attachments: [arquivoPdf.getAs(MimeType.PDF)] });
        
        planilha.getRange(i + 1, CONFIG.COLUNAS.STATUS).setValue(`Enviado (${new Date().toLocaleDateString()})`);
        processados++;
      } catch (erro) {
        planilha.getRange(i + 1, CONFIG.COLUNAS.STATUS).setValue(`Erro: ${erro.message}`);
      }
    }
  }
  return `Processo concluído! ${processados} certificados enviados.`;
}