/**
 * O portal de transparência e a página de canais oficiais no site, enquanto a
 * Redação de Petrópolis não está no ar.
 *
 * Usa os mesmos geradores que a Redação usa ao publicar
 * (lib/transparencia/paginas.ts, com o esqueleto de lib/site/esqueleto.ts):
 * quando a equipe enviar os documentos pela tela Transparência, a Redação
 * grava por cima, nos mesmos endereços. Até lá, os documentos oficiais ficam
 * em pagina/site/transparencia/arquivos/ e são listados em DOCUMENTOS, abaixo;
 * ainda não há código de verificação (ele nasce na trilha de auditoria da
 * Redação).
 *
 * Documento com dados de pessoas só entra aqui já tarjado (CPF, identidade,
 * endereço, e-mail), e em imagem, sem camada de texto por baixo da tarja.
 *
 *   npx tsx scripts/gerar-transparencia-do-site.ts
 *
 * Grava em pagina/site/: transparencia/ (index.html e .htaccess) e
 * canais-oficiais/ (index.html e .htaccess). Depois, publique esses arquivos e
 * os PDFs na Hostinger (pagina/README.md).
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { usarChatDoSite, usarFolhaDoSite } from '../lib/site/esqueleto'
import { DADOS_DA_FILIAL } from '../lib/site/juridico'
import { htaccessDoPortal, paginaDaTransparencia, paginaDosCanais, type DocumentoNoPortal } from '../lib/transparencia/paginas'
import type { Canal, Categoria } from '../lib/transparencia/regras'

const SITE = join(process.cwd(), 'pagina', 'site')
const ORIGEM = 'https://cruzvermelhapetropolis.org'
const AGORA = new Date()

const versao = (arquivo: string) => createHash('sha256').update(readFileSync(join(SITE, arquivo))).digest('hex').slice(0, 10)

// As mesmas tags versionadas que o gerador do site põe nas páginas dele.
usarFolhaDoSite(`<link rel="stylesheet" href="/assets/site.css?v=${versao('assets/site.css')}">`)
usarChatDoSite(`<!-- Chat de contato por e-mail (o mesmo da home) -->
    <link rel="stylesheet" href="/chat/chat.css?v=${versao('chat/chat.css')}">
    <script src="/chat/chat.js?v=${versao('chat/chat.js')}" defer></script>`)

type Documento = { arquivo: string; categoria: Categoria; titulo: string; periodo: string; descricao: string; publicadoEm: string }

const DOCUMENTOS: Documento[] = [
  {
    arquivo: 'ata-de-eleicao-e-posse-2026.pdf', categoria: 'atas', titulo: 'Ata de eleição e posse da Diretoria Municipal (31/08/2026)', periodo: 'Mandato de 31/08/2026 a 30/08/2030',
    descricao: 'Ata da Assembleia Geral Ordinária que elegeu e deu posse à Diretoria Municipal, registrada no Registro Civil de Pessoas Jurídicas de Petrópolis em 08/10/2026. Versão pública: CPF, identidade, endereço e e-mail das pessoas, os selos de assinatura digital e o selo do cartório estão tarjados; a íntegra pode ser pedida pelo pedido de documentos.',
    publicadoEm: '2026-12-08T12:00:00Z',
  },
  {
    arquivo: 'comprovante-de-inscricao-no-cnpj.pdf', categoria: 'certidoes', titulo: 'Comprovante de inscrição e de situação cadastral no CNPJ', periodo: 'Emitido em 07/12/2026',
    descricao: `Comprovante do CNPJ ${DADOS_DA_FILIAL.cnpj}, emitido no site da Receita Federal. Situação cadastral: ativa.`,
    publicadoEm: '2026-12-08T12:00:00Z',
  },
]

async function main() {
  const pastaDosArquivos = join(SITE, 'transparencia', 'arquivos')
  const publicadoEm = AGORA.toISOString()

  const documentos: DocumentoNoPortal[] = DOCUMENTOS.map((d, i) => {
    const bytes = readFileSync(join(pastaDosArquivos, d.arquivo))
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    console.log(`arquivo: transparencia/arquivos/${d.arquivo} (${bytes.length} bytes, SHA-256 ${sha256.slice(0, 12)}…)`)
    return {
      id: `site-${i + 1}`, categoria: d.categoria, titulo: d.titulo, descricao: d.descricao, periodo: d.periodo,
      atual: { nome: d.arquivo, tamanho: bytes.length, sha256, url: `${ORIGEM}/transparencia/arquivos/${d.arquivo}`, publicadoEm: d.publicadoEm, codigo: null },
      anteriores: [],
    }
  })

  writeFileSync(join(SITE, 'transparencia', 'index.html'), paginaDaTransparencia({ documentos, parcerias: [], agora: AGORA, indexar: true }))
  writeFileSync(join(SITE, 'transparencia', '.htaccess'), htaccessDoPortal(true))

  const f = DADOS_DA_FILIAL
  const canais: Canal[] = [
    { tipo: 'site', rotulo: 'Site', valor: 'cruzvermelhapetropolis.org', url: `${ORIGEM}/` },
    { tipo: 'email', rotulo: 'E-mail', valor: f.email, url: `mailto:${f.email}` },
    ...f.fixos.map((t): Canal => ({ tipo: 'telefone', rotulo: 'Telefone fixo', valor: t, url: null })),
    ...f.telefones.map((t): Canal => ({ tipo: 'whatsapp', rotulo: 'Telefone e WhatsApp', valor: t, url: `https://wa.me/55${t.replace(/\D/g, '')}` })),
    { tipo: 'instagram', rotulo: 'Instagram', valor: `@${f.instagram}`, url: `https://www.instagram.com/${f.instagram}/` },
    { tipo: 'endereco', rotulo: 'Endereço', valor: 'Rua Carlos Gomes, 6 — Centro, Petrópolis/RJ, CEP 25680-120', url: null },
    { tipo: 'cnpj', rotulo: 'CNPJ', valor: f.cnpj, url: null },
  ]
  const paginaDeCanais = paginaDosCanais({
    versao: 1, canais, observacao: 'A filial não pede doações por mensagem de pessoas físicas nem em contas de terceiros: doe só pela página Doe deste site.',
    publicadoEm, codigo: null, hash: null, chaveId: null, agora: AGORA, indexar: true,
  })
  // Sem a trilha no ar, a frase de que a lista "é registrada" ainda não vale: vai no futuro.
  const FRASE = 'Esta lista é registrada na trilha pública de auditoria a cada versão: não muda sem deixar registro.'
  if (!paginaDeCanais.includes(FRASE)) throw new Error('Não achei a frase da trilha na página de canais.')
  mkdirSync(join(SITE, 'canais-oficiais'), { recursive: true })
  writeFileSync(join(SITE, 'canais-oficiais', 'index.html'), paginaDeCanais.replace(FRASE,
    'Quando a trilha pública de auditoria da filial entrar no ar, cada versão desta lista será registrada nela: não mudará sem deixar registro.'))
  writeFileSync(join(SITE, 'canais-oficiais', '.htaccess'), htaccessDoPortal(true))
  console.log('páginas: transparencia/index.html e canais-oficiais/index.html')
}

main().catch((e) => { console.error(e); process.exit(1) })
