"use client";
import Link from "next/link";
import { useEffect, useState, type ClipboardEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import CadastroModal from "./CadastroModal";
function normalizarTexto(valor: string) {
  return valor
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}
function PreviewArquivo({ arquivo }: { arquivo: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const local = URL.createObjectURL(arquivo);
    setUrl(local);
    return () => URL.revokeObjectURL(local);
  }, [arquivo]);
  return url ? <img src={url} alt="Imagem selecionada" className="h-28 w-full rounded-xl bg-white object-contain" /> : null;
}

async function comprimirPrint(arquivo: File): Promise<File> {
  const bitmap = await createImageBitmap(arquivo);
  try {
    const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));
    const ctx = canvas.getContext("2d");
    if (!ctx) return arquivo;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.92));
    if (!blob || blob.type !== "image/webp" || (escala === 1 && blob.size >= arquivo.size)) return arquivo;
    return new File([blob], arquivo.name.replace(/\.[^.]+$/, "") + ".webp", { type: blob.type });
  } finally {
    bitmap.close();
  }
}

export default function AdminPage() {
  const supabase = createClient();
  const [abrirFormulario, setAbrirFormulario] = useState(false);
  const [abrirModalCadastro, setAbrirModalCadastro] = useState(false);
const [modoCadastro, setModoCadastro] = useState<"ia" | "manual" | null>(null);
const [produtos, setProdutos] = useState<any[]>([]);
const [buscaAdmin, setBuscaAdmin] = useState("");
const [lojaAdmin, setLojaAdmin] = useState("Todas");
const [statusAdmin, setStatusAdmin] = useState("Todos");
const [selecionados, setSelecionados] = useState<number[]>([]);
const [acaoEmLote, setAcaoEmLote] = useState(false);
const [paginaAtual, setPaginaAtual] = useState(1);
const [ordenacao, setOrdenacao] = useState("recentes");
const [mensagemSucesso, setMensagemSucesso] = useState("");
const [avisoSessaoMl, setAvisoSessaoMl] = useState("");
const [preparandoProduto, setPreparandoProduto] = useState(false);
const [salvandoProduto, setSalvandoProduto] = useState(false);
const [linkProdutoDireto, setLinkProdutoDireto] = useState("");
const totalProdutos = produtos.length;
const totalPrecosAlterados = produtos.filter(
  (produto) => produto.preco_alterado
).length;

const totalDestaques = produtos.filter(
  (produto) => produto.destaque
).length;

const totalAtivos = produtos.filter(
  (produto) => produto.ativo
).length;

const totalLojas = new Set(
  produtos.map((produto) => produto.loja)
).size;
const [imagem, setImagem] = useState<File | null>(null);
const [imagensGaleria, setImagensGaleria] = useState<string[]>([]);
const [imagensExtras, setImagensExtras] = useState<File[]>([]);
const [processandoPrint, setProcessandoPrint] = useState(false);

async function colarImagens(evento: ClipboardEvent<HTMLFormElement>) {
  const arquivos = Array.from(evento.clipboardData.items)
    .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
    .map((item) => item.getAsFile())
    .filter((item): item is File => item !== null);
  if (!arquivos.length) return;
  evento.preventDefault();
  if (salvandoProduto || processandoPrint) return;
  setProcessandoPrint(true);
  try {
    const fotos = await Promise.all(arquivos.map(async (arquivo) => {
      const ext = arquivo.type.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "png";
      const foto = new File([arquivo], `print-${crypto.randomUUID()}.${ext}`, { type: arquivo.type });
      try { return await comprimirPrint(foto); } catch { return foto; }
    }));
    if (!imagem && !formulario.imagem) {
      setImagem(fotos[0]);
      setImagensExtras((atuais) => [...atuais, ...fotos.slice(1)]);
    } else {
      setImagensExtras((atuais) => [...atuais, ...fotos]);
    }
  } finally {
    setProcessandoPrint(false);
  }
}
const [editandoId, setEditandoId] = useState<number | null>(null);
  const [formulario, setFormulario] = useState({
  nome: "",
  categoria: "",
  loja: "Mercado Livre",
  precoAntigo: "",
  precoAtual: "",
  link: "",
  linkAfiliado: "",
  cupom: "",
  imagem: "",
  parcelas: "",
freteGratis: false,
avaliacao: "",
vendas: "",
  destaque: false,
  gamer: false,
  ativo: true,
  temEmCasa: false,
  reviewCompleta: false,
  videoUrl: "",
  reviewLinkCompra: "",
  compartilhamentoTitulo: "",
  compartilhamentoDescricao: "",
  opiniaoCasal: "",
notaCasal: "",
tempoDeUso: "",
    dataInicioUso: "",
    pontosPositivos: "",
pontosNegativos: "",
monitoramentoManual: false,

});
async function carregarProdutos() {
  const { data, error } = await supabase
    .from("produtos")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }

  setProdutos(data || []);
}

useEffect(() => {
  carregarProdutos();

}, []);
async function sair() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Erro ao sair:", error);
    alert("Não foi possível sair.");
    return;
  }

  window.location.assign("/login");
}

async function editarProduto(produto: any) {
  setEditandoId(produto.id);

  const { data: imagensSalvas, error: erroImagens } =
    await supabase
      .from("produto_imagens")
      .select("url")
      .eq("produto_id", produto.id)
      .order("ordem", { ascending: true });

  if (erroImagens) {
    console.error("Erro ao carregar galeria:", erroImagens);
  }

  setFormulario({
    nome: produto.nome,
    categoria: produto.categoria,
    loja: produto.loja,
    precoAntigo: produto.preco_antigo?.toString() || "",
    precoAtual: produto.preco_atual?.toString() || "",
    link: produto.link || "",
    linkAfiliado: produto.link_afiliado ?? "",
    cupom: produto.cupom || "",
    imagem: produto.imagem || "",
    parcelas: produto.parcelas || "",
    freteGratis: produto.frete_gratis ?? false,
    avaliacao: produto.avaliacao?.toString() || "",
    vendas: produto.vendas || "",
    destaque: produto.destaque || false,
    gamer: produto.gamer ?? false,
    ativo: produto.ativo ?? true,
    temEmCasa: produto.tem_em_casa ?? false,
    reviewCompleta: produto.review_completa ?? false,
    videoUrl: produto.video_url ?? "",
    reviewLinkCompra: produto.review_link_compra ?? "",
    compartilhamentoTitulo: produto.compartilhamento_titulo ?? "",
    compartilhamentoDescricao: produto.compartilhamento_descricao ?? "",
    opiniaoCasal: produto.opiniao_casal ?? "",
    notaCasal: produto.nota_casal?.toString() ?? "",
    tempoDeUso: produto.tempo_de_uso ?? "",
    dataInicioUso: produto.data_inicio_uso ?? "",
    pontosPositivos: produto.pontos_positivos ?? "",
    pontosNegativos: produto.pontos_negativos ?? "",
    monitoramentoManual: produto.monitoramento_manual ?? false,
  });

  setLinkProdutoDireto(produto.link || "");
  setImagem(null);
  setImagensGaleria(
    imagensSalvas?.map((item) => item.url) || []
  );
  setImagensExtras([]);
  setAbrirFormulario(true);
}

async function excluirProduto(id: number) {
  const produto = produtos.find((p) => p.id === id);

const confirmar = window.confirm(
  `Tem certeza que deseja excluir?\n\n${produto?.nome || "Produto selecionado"}`
);

if (!confirmar) return;

  const { error } = await supabase
    .from("produtos")
    .delete()
    .eq("id", id);

  if (error) {
    console.error(error);
    alert(error.message);
    return;
  }

  carregarProdutos();
}

function alternarSelecaoProduto(id: number) {
  setSelecionados((atuais) =>
    atuais.includes(id)
      ? atuais.filter((item) => item !== id)
      : [...atuais, id]
  );
}

async function executarAcaoEmLote(
  acao: "ativar" | "desativar" | "destacar" | "remover-destaque" | "excluir"
) {
  if (selecionados.length === 0 || acaoEmLote) return;

  const quantidade = selecionados.length;
  const rotulos = {
    ativar: "ativar",
    desativar: "desativar",
    destacar: "colocar em destaque",
    "remover-destaque": "remover do destaque",
    excluir: "EXCLUIR PERMANENTEMENTE",
  };

  const confirmar = window.confirm(
    acao === "excluir"
      ? `Tem certeza que deseja EXCLUIR PERMANENTEMENTE ${quantidade} produto(s) selecionado(s)?\n\nEsta ação não pode ser desfeita.`
      : `Deseja ${rotulos[acao]} ${quantidade} produto(s) selecionado(s)?`
  );

  if (!confirmar) return;

  setAcaoEmLote(true);

  try {
    let error: any = null;

    if (acao === "excluir") {
      const resultado = await supabase
        .from("produtos")
        .delete()
        .in("id", selecionados);
      error = resultado.error;
    } else {
      const alteracoes =
        acao === "ativar"
          ? { ativo: true, updated_at: new Date().toISOString() }
          : acao === "desativar"
            ? { ativo: false, updated_at: new Date().toISOString() }
            : acao === "destacar"
              ? { destaque: true, updated_at: new Date().toISOString() }
              : { destaque: false, updated_at: new Date().toISOString() };

      const resultado = await supabase
        .from("produtos")
        .update(alteracoes)
        .in("id", selecionados);
      error = resultado.error;
    }

    if (error) {
      console.error(error);
      alert(error.message || "Não foi possível concluir a ação em lote.");
      return;
    }

    setMensagemSucesso(
      acao === "excluir"
        ? `${quantidade} produto(s) excluído(s) com sucesso!`
        : `Ação aplicada em ${quantidade} produto(s)!`
    );
    setSelecionados([]);
    await carregarProdutos();

    setTimeout(() => setMensagemSucesso(""), 3000);
  } finally {
    setAcaoEmLote(false);
  }
}

async function prepararProdutoComIa() {
if (!linkProdutoDireto.trim()) {
  alert("Informe o link direto do produto.");
  return;
}
  setPreparandoProduto(true);

  try {
    console.log(">>> ENVIANDO PARA API");
    const resposta = await fetch("/api/preparar-produto", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
  link: linkProdutoDireto.trim(),
}),
    });

    const resultado = await resposta.json();
    console.log(">>> RETORNO DA API", resultado);

    if (!resposta.ok) {
      alert(resultado.error || "Não foi possível preparar o produto.");
      return;
    }

    const dados = resultado.dados;

setFormulario((formularioAtual) => ({
  ...formularioAtual,
  link: linkProdutoDireto.trim(),
  nome: dados.nome || formularioAtual.nome,
  categoria: dados.categoria || formularioAtual.categoria,
  loja: dados.loja || formularioAtual.loja,
  precoAntigo: dados.precoAntigo || formularioAtual.precoAntigo,
  precoAtual: dados.precoAtual || formularioAtual.precoAtual,
  imagem: dados.imagem || formularioAtual.imagem,
  parcelas: dados.parcelas || formularioAtual.parcelas,
freteGratis: dados.freteGratis ?? formularioAtual.freteGratis,
avaliacao:
  dados.avaliacao?.toString() ||
  formularioAtual.avaliacao,

vendas:
  dados.vendas ||
  formularioAtual.vendas,
}));
setImagensGaleria(dados.imagensGaleria || []);
setAvisoSessaoMl(dados.avisoSessaoMercadoLivre || "");
setPreparandoProduto(false);
  } catch (error) {
    console.error(error);
    alert("Erro ao conectar com a API.");
  } finally {
    setPreparandoProduto(false);
  }
}
function limparFormularioProduto() {
  setEditandoId(null);
  setImagem(null);
  setImagensGaleria([]);
  setImagensExtras([]);
  setLinkProdutoDireto("");
  setAvisoSessaoMl("");

  setFormulario({
    nome: "",
    categoria: "",
    loja: "Mercado Livre",
    precoAntigo: "",
    precoAtual: "",
    link: "",
    linkAfiliado: "",
    cupom: "",
    imagem: "",
    parcelas: "",
    freteGratis: false,
    avaliacao: "",
    vendas: "",
    destaque: false,
    gamer: false,
    ativo: true,
    temEmCasa: false,
    reviewCompleta: false,
    videoUrl: "",
    reviewLinkCompra: "",
    compartilhamentoTitulo: "",
    compartilhamentoDescricao: "",
    opiniaoCasal: "",
    notaCasal: "",
    tempoDeUso: "",
    dataInicioUso: "",
    pontosPositivos: "",
    pontosNegativos: "",
    monitoramentoManual: false,
  });
}
async function salvarProduto() {
  let imagemUrl = formulario.imagem || "";

if (imagem) {
  const nomeArquivo = `${Date.now()}-${imagem.name}`;

  const { error: erroUpload } = await supabase.storage
    .from("produtos")
    .upload(nomeArquivo, imagem);

  if (erroUpload) {
  console.error(erroUpload);
  alert(erroUpload.message);
  return;
}

imagemUrl = supabase.storage
  .from("produtos")
  .getPublicUrl(nomeArquivo).data.publicUrl;
}

const dadosProduto = {
  nome: formulario.nome,
  categoria: formulario.categoria,
  loja: formulario.loja,
  preco_antigo: Number(formulario.precoAntigo) || null,
  preco_atual: Number(formulario.precoAtual),
  imagem: imagemUrl,
  link: formulario.link,
  link_afiliado: formulario.linkAfiliado,
  cupom: formulario.cupom,
 parcelas: formulario.parcelas || null,
frete_gratis: formulario.freteGratis,
avaliacao: formulario.avaliacao
  ? Number(formulario.avaliacao)
  : null,
vendas: formulario.vendas || null,
  destaque: formulario.destaque,
  gamer: formulario.gamer,
    ativo: formulario.ativo,
    monitoramento_manual:
      formulario.loja.toLowerCase().includes("mercado livre") || formulario.monitoramentoManual,
    updated_at: new Date().toISOString(),
    preco_manual_atualizado_em:
      formulario.loja.toLowerCase().includes("mercado livre") || formulario.monitoramentoManual
        ? new Date().toISOString()
        : null,
    tem_em_casa: formulario.temEmCasa,
    review_completa: formulario.reviewCompleta,
    video_url: formulario.videoUrl || null,
    review_link_compra: formulario.reviewLinkCompra || null,
    compartilhamento_titulo: formulario.compartilhamentoTitulo.trim() || null,
    compartilhamento_descricao: formulario.compartilhamentoDescricao.trim() || null,
    opiniao_casal: formulario.opiniaoCasal || null,
nota_casal: formulario.notaCasal
  ? Number(formulario.notaCasal)
  : null,
tempo_de_uso: formulario.tempoDeUso || null,
data_inicio_uso: formulario.dataInicioUso || null,
pontos_positivos: formulario.pontosPositivos || null,
pontos_negativos: formulario.pontosNegativos || null,
};

let error;
let produtoSalvo;

if (editandoId) {
  const { data, error: erroUpdate } = await supabase
    .from("produtos")
    .update(dadosProduto)
    .eq("id", editandoId)
    .select()
    .single();

  produtoSalvo = data;
  error = erroUpdate;
} else {
  const linksParaVerificar = Array.from(
    new Set(
      [
        dadosProduto.link,
        dadosProduto.link_afiliado,
      ]
        .map((link) =>
          link?.trim()
        )
        .filter(
          (link): link is string =>
            Boolean(link)
        )
    )
  );

  let produtoExistente:
    | {
        id: number;
        nome: string;
        loja: string;
      }
    | null = null;

  if (
    linksParaVerificar.length > 0
  ) {
    const {
      data: encontradoNoLink,
      error: erroBuscaLink,
    } = await supabase
      .from("produtos")
      .select("id, nome, loja")
      .in(
        "link",
        linksParaVerificar
      )
      .limit(1)
      .maybeSingle();

    if (erroBuscaLink) {
      console.error(
        "Erro ao verificar duplicação:",
        erroBuscaLink
      );

      alert(
        "Não foi possível verificar se o produto já está cadastrado."
      );

      return;
    }

    produtoExistente =
      encontradoNoLink;

    if (!produtoExistente) {
      const {
        data:
          encontradoNoLinkAfiliado,
        error:
          erroBuscaLinkAfiliado,
      } = await supabase
        .from("produtos")
        .select(
          "id, nome, loja"
        )
        .in(
          "link_afiliado",
          linksParaVerificar
        )
        .limit(1)
        .maybeSingle();

      if (
        erroBuscaLinkAfiliado
      ) {
        console.error(
          "Erro ao verificar link afiliado:",
          erroBuscaLinkAfiliado
        );

        alert(
          "Não foi possível verificar se o produto já está cadastrado."
        );

        return;
      }

      produtoExistente =
        encontradoNoLinkAfiliado;
    }
  }
if (
  !produtoExistente &&
  dadosProduto.nome.trim()
) {
  const {
    data: produtosMesmaLoja,
    error: erroBuscaNome,
  } = await supabase
    .from("produtos")
    .select("id, nome, loja")
    .eq("loja", dadosProduto.loja);

  if (erroBuscaNome) {
    console.error(
      "Erro ao verificar nome duplicado:",
      erroBuscaNome
    );

    alert(
      "Não foi possível verificar se o produto já está cadastrado."
    );

    return;
  }

  const nomeNormalizado =
    normalizarTexto(
      dadosProduto.nome
    );

  produtoExistente =
    produtosMesmaLoja?.find(
      (produto) =>
        normalizarTexto(
          produto.nome
        ) === nomeNormalizado
    ) ?? null;
}
  if (produtoExistente) {
    alert(
      `Este produto já está cadastrado.\n\n` +
        `ID: ${produtoExistente.id}\n` +
        `Produto: ${produtoExistente.nome}\n` +
        `Loja: ${produtoExistente.loja}`
    );

    return;
  }

  const {
    data,
    error: erroInsert,
  } = await supabase
    .from("produtos")
    .insert(dadosProduto)
    .select()
    .single();

  produtoSalvo = data;
  error = erroInsert;
}

 if (error) {
  console.error(error);
  alert(error.message);
  return;
}
if (editandoId) {
  await supabase
    .from("produto_imagens")
    .delete()
    .eq("produto_id", produtoSalvo.id);
}
if (imagensExtras.length > 0) {
  for (let i = 0; i < imagensExtras.length; i++) {
    const arquivo = imagensExtras[i];

    const nomeArquivo =
      `${Date.now()}-${i}-${arquivo.name}`;

    const { error: erroUploadExtra } =
      await supabase.storage
        .from("produtos")
        .upload(nomeArquivo, arquivo);

    if (erroUploadExtra) {
      console.error(erroUploadExtra);
      continue;
    }

    const url =
      supabase.storage
        .from("produtos")
        .getPublicUrl(nomeArquivo)
        .data.publicUrl;
console.log("Produto salvo:", produtoSalvo);

console.log({
  produto_id: produtoSalvo?.id,
  url,
  ordem: i + 1,
});
    await supabase
      .from("produto_imagens")
            .insert({
        produto_id: produtoSalvo.id,
        url,
        ordem: i + 1,
      });
  }
}
if (imagensGaleria.length > 0) {
  for (let i = 0; i < imagensGaleria.length; i++) {
    const url = imagensGaleria[i];

    const { error: erroImagemAutomatica } = await supabase
      .from("produto_imagens")
      .insert({
        produto_id: produtoSalvo.id,
        url,
        ordem: imagensExtras.length + i + 1,
      });

    if (erroImagemAutomatica) {
      console.error(
        "Erro ao salvar imagem automática:",
        erroImagemAutomatica
      );
    }
  }
}
setMensagemSucesso("Produto salvo com sucesso!");

setTimeout(() => {
  setMensagemSucesso("");
}, 3000);
    
  setEditandoId(null);
setImagem(null);
carregarProdutos();

  setFormulario({
  nome: "",
  categoria: "",
  loja: "Mercado Livre",
  precoAntigo: "",
  precoAtual: "",
  link: "",
  linkAfiliado: "",
  cupom: "",
  imagem: "",
  parcelas: "",
freteGratis: false,
avaliacao: "",
vendas: "",
  destaque: false,
  gamer: false,
  ativo: true,
  temEmCasa: false,
  reviewCompleta: false,
  videoUrl: "",
    reviewLinkCompra: "",
    compartilhamentoTitulo: "",
    compartilhamentoDescricao: "",
    opiniaoCasal: "",
notaCasal: "",
tempoDeUso: "",
    dataInicioUso: "",
    pontosPositivos: "",
pontosNegativos: "",
  monitoramentoManual: false,
});

  setAbrirFormulario(false);

}
async function executarSalvamentoProduto() {
  if (salvandoProduto) return;

  setSalvandoProduto(true);

  try {
    await salvarProduto();
  } finally {
    setSalvandoProduto(false);
  }
}
const produtosFiltrados = produtos.filter((produto) => {
  const termo = buscaAdmin.toLowerCase();

  const correspondeBusca =
    produto.nome.toLowerCase().includes(termo) ||
    produto.loja.toLowerCase().includes(termo) ||
    produto.categoria.toLowerCase().includes(termo);

  const correspondeLoja =
    lojaAdmin === "Todas" || produto.loja === lojaAdmin;

  const correspondeStatus =
    statusAdmin === "Todos" ||
    (statusAdmin === "Ativos" && produto.ativo) ||
    (statusAdmin === "Inativos" && !produto.ativo);

  return correspondeBusca && correspondeLoja && correspondeStatus;
});
const produtosOrdenados = [...produtosFiltrados].sort((a, b) => {
  switch (ordenacao) {
    case "nome-az":
      return a.nome.localeCompare(b.nome);

    case "nome-za":
      return b.nome.localeCompare(a.nome);

    case "destaques":
      return Number(b.destaque) - Number(a.destaque);

    case "ativos":
      return Number(b.ativo) - Number(a.ativo);

    case "recentes":
    default:
      return b.id - a.id;
  }
});
const produtosPorPagina = 10;

const totalPaginas = Math.max(
  1,
  Math.ceil(produtosOrdenados.length / produtosPorPagina)
);

const indiceInicial = (paginaAtual - 1) * produtosPorPagina;
const indiceFinal = indiceInicial + produtosPorPagina;

const produtosPaginados = produtosOrdenados.slice(
  indiceInicial,
  indiceFinal
);

const idsPaginaAtual = produtosPaginados.map((produto) => Number(produto.id));
const idsFiltrados = produtosOrdenados.map((produto) => Number(produto.id));
const paginaTodaSelecionada =
  idsPaginaAtual.length > 0 &&
  idsPaginaAtual.every((id) => selecionados.includes(id));

function alternarSelecaoPagina() {
  setSelecionados((atuais) => {
    if (paginaTodaSelecionada) {
      return atuais.filter((id) => !idsPaginaAtual.includes(id));
    }
    return Array.from(new Set([...atuais, ...idsPaginaAtual]));
  });
}

function selecionarTodosFiltrados() {
  setSelecionados((atuais) =>
    Array.from(new Set([...atuais, ...idsFiltrados]))
  );
}

  return (
    <main className="min-h-screen bg-slate-100 px-6 py-10 text-slate-950">
        {mensagemSucesso && (
  <div className="fixed right-6 top-6 z-[100] rounded-xl bg-green-600 px-5 py-4 font-bold text-white shadow-xl">
    ✅ {mensagemSucesso}
  </div>
 )}{totalPrecosAlterados > 0 && (
  <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-yellow-300 bg-yellow-50 p-5 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p className="text-lg font-bold text-yellow-900">
        ⚠ {totalPrecosAlterados} produto(s) tiveram alteração de preço.
      </p>

      <p className="mt-1 text-sm text-yellow-700">
        Revise as alterações antes de atualizar os preços publicados.
      </p>
    </div>

   <Link
  href="/admin/monitor"
  className="rounded-xl bg-yellow-500 px-5 py-3 font-black text-yellow-950 hover:bg-yellow-400"
>
  Revisar alterações
</Link>
  </div>
)}

<div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-pink-500">
              Achados do Casal
            </p>

            <h1 className="mt-2 text-4xl font-black">
              Painel Administrativo
            </h1>

            <p className="mt-2 text-slate-600">
              Cadastre, edite e organize as ofertas do site.
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-4">
  <div className="rounded-2xl bg-white p-6 shadow">
    <p className="text-sm text-slate-500">Produtos</p>
    <p className="mt-2 text-3xl font-black">{totalProdutos}</p>
  </div>

  <div className="rounded-2xl bg-white p-6 shadow">
    <p className="text-sm text-slate-500">Em destaque</p>
    <p className="mt-2 text-3xl font-black text-pink-500">
      {totalDestaques}
    </p>
  </div>

  <div className="rounded-2xl bg-white p-6 shadow">
    <p className="text-sm text-slate-500">Ativos</p>
    <p className="mt-2 text-3xl font-black text-green-600">
      {totalAtivos}
    </p>
  </div>

  <div className="rounded-2xl bg-white p-6 shadow">
    <p className="text-sm text-slate-500">Lojas</p>
    <p className="mt-2 text-3xl font-black">
      {totalLojas}
    </p>
  </div>
</div>
          </div>
<div className="flex items-center gap-3">
  <Link
    href="/admin"
    className="rounded-xl border border-slate-300 bg-white px-5 py-4 font-black text-slate-700 hover:bg-slate-50"
  >
    📦 Produtos
  </Link>

  <Link
    href="/admin/monitor"
    className="rounded-xl border border-slate-300 bg-white px-5 py-4 font-black text-slate-700 hover:bg-slate-50"
  >
    📈 Monitor
  </Link>

  <button
    type="button"
    onClick={sair}
    className="rounded-xl border border-slate-300 bg-white px-6 py-4 font-black text-slate-700 hover:bg-slate-50"
  >
    Sair
  </button>

  <button
    type="button"
    onClick={() => setAbrirModalCadastro(true)}
    className="rounded-xl bg-blue-950 px-6 py-4 font-black text-white hover:bg-blue-900"
  >
    + Novo Produto
  </button>
</div>
        </div>

        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-black">
            Produtos cadastrados
          </h2> 
          <p className="mt-1 text-sm text-slate-500">
  Exibindo {produtosFiltrados.length} de {produtos.length} produtos
</p>
          
  <div className="mt-4 flex gap-3">
  <input
    type="search"
    placeholder="Pesquisar por nome, loja ou categoria..."
    value={buscaAdmin}
    onChange={(e) => {
      setBuscaAdmin(e.target.value);
      setPaginaAtual(1);
    }}
    className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-900"
  />

  <select
    value={lojaAdmin}
    onChange={(e) => {
      setLojaAdmin(e.target.value);
      setPaginaAtual(1);
    }}
    className="rounded-xl border border-slate-300 bg-white px-4 py-3"
  >
    <option>Todas</option>

    {[...new Set(produtos.map((p) => p.loja))].map((loja) => (
      <option key={loja} value={loja}>
        {loja}
      </option>
    ))}
 </select>

<select
  value={statusAdmin}
  onChange={(e) => {
    setStatusAdmin(e.target.value);
    setPaginaAtual(1);
  }}
  className="rounded-xl border border-slate-300 bg-white px-4 py-3"
>
  <option value="Todos">Todos os status</option>
  <option value="Ativos">🟢 Somente ativos</option>
  <option value="Inativos">⚪ Somente inativos</option>
</select>

<select
  value={ordenacao}
  onChange={(e) => {
    setOrdenacao(e.target.value);
    setPaginaAtual(1);
  }}
  className="rounded-xl border border-slate-300 bg-white px-4 py-3"
>
  <option value="recentes">🕒 Mais recentes</option>
  <option value="nome-az">🔤 Nome A → Z</option>
  <option value="nome-za">🔤 Nome Z → A</option>
  <option value="destaques">⭐ Destaques primeiro</option>
  <option value="ativos">🟢 Ativos primeiro</option>
</select>

</div>

<div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
  <div className="flex flex-wrap items-center gap-3">
    <label className="flex items-center gap-2 font-bold text-slate-700">
      <input
        type="checkbox"
        checked={paginaTodaSelecionada}
        onChange={alternarSelecaoPagina}
        className="h-5 w-5"
      />
      Selecionar esta página
    </label>

    <button
      type="button"
      onClick={selecionarTodosFiltrados}
      disabled={idsFiltrados.length === 0}
      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold hover:bg-slate-100 disabled:opacity-40"
    >
      Selecionar todos filtrados ({idsFiltrados.length})
    </button>

    {selecionados.length > 0 && (
      <>
        <span className="rounded-full bg-blue-100 px-3 py-1.5 text-sm font-black text-blue-800">
          {selecionados.length} selecionado(s)
        </span>

        <button
          type="button"
          onClick={() => setSelecionados([])}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold hover:bg-slate-100"
        >
          Limpar seleção
        </button>
      </>
    )}
  </div>

  {selecionados.length > 0 && (
    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
      <button
        type="button"
        disabled={acaoEmLote}
        onClick={() => executarAcaoEmLote("ativar")}
        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-black text-white hover:bg-green-700 disabled:opacity-50"
      >
        🟢 Ativar
      </button>
      <button
        type="button"
        disabled={acaoEmLote}
        onClick={() => executarAcaoEmLote("desativar")}
        className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-black text-white hover:bg-slate-800 disabled:opacity-50"
      >
        ⚪ Desativar
      </button>
      <button
        type="button"
        disabled={acaoEmLote}
        onClick={() => executarAcaoEmLote("destacar")}
        className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-black text-yellow-950 hover:bg-yellow-300 disabled:opacity-50"
      >
        ⭐ Destacar
      </button>
      <button
        type="button"
        disabled={acaoEmLote}
        onClick={() => executarAcaoEmLote("remover-destaque")}
        className="rounded-lg border border-yellow-300 bg-white px-4 py-2 text-sm font-black text-yellow-800 hover:bg-yellow-50 disabled:opacity-50"
      >
        Remover destaque
      </button>
      <button
        type="button"
        disabled={acaoEmLote}
        onClick={() => executarAcaoEmLote("excluir")}
        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-black text-white hover:bg-red-700 disabled:opacity-50"
      >
        🗑️ Excluir selecionados
      </button>
    </div>
  )}
</div>

          <div className="mt-6 space-y-3">

  {produtos.length === 0 ? (

    <div className="py-12 text-center">
  <div className="text-5xl">🔍</div>

  <h3 className="mt-4 text-xl font-bold">
    Nenhum produto encontrado
  </h3>

  <p className="mt-2 text-slate-500">
    Tente alterar a pesquisa ou os filtros.
  </p>
</div>

  ) : (

    produtosPaginados.map((produto: any) => (

      <div
        key={produto.id}
        className={`flex items-center justify-between rounded-xl border p-4 transition ${
          selecionados.includes(produto.id)
            ? "border-blue-400 bg-blue-50"
            : "border-slate-200"
        }`}
      >

        <div className="flex items-center gap-4">

  <input
    type="checkbox"
    checked={selecionados.includes(produto.id)}
    onChange={() => alternarSelecaoProduto(produto.id)}
    className="h-5 w-5 shrink-0"
    aria-label={`Selecionar ${produto.nome}`}
  />

  <img
    src={produto.imagem}
    alt={produto.nome}
    className="h-16 w-16 rounded-lg border object-contain bg-white p-1"
  />

  <div>
    <h3 className="font-bold">
      {produto.nome}
    </h3>

    <p className="text-sm text-slate-500">
      {produto.loja}
    </p>

    <p className="mt-1 text-lg font-bold text-green-700">
      {produto.precoAtual}
    </p>
    <div className="mt-2 flex gap-2">

  {produto.monitoramento_manual && (
    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">🖐️ ML MANUAL</span>
  )}

  {produto.destaque && (
    <span className="rounded-full bg-yellow-100 px-2 py-1 text-xs font-bold text-yellow-700">
      ⭐ Destaque
    </span>
  )}

  <span
    className={`rounded-full px-2 py-1 text-xs font-bold ${
      produto.ativo
        ? "bg-green-100 text-green-700"
        : "bg-slate-200 text-slate-600"
    }`}
  >
    {produto.ativo ? "🟢 Ativo" : "⚪ Inativo"}
  </span>

</div>
  </div>

</div>

        <div className="flex gap-3">

         <button
  type="button"
  onClick={() => editarProduto(produto)}
  className="rounded-lg bg-yellow-400 px-3 py-2 font-bold"
>
  ✏️
</button>

          <button
  type="button"
  onClick={() => excluirProduto(produto.id)}
  className="rounded-lg bg-red-500 px-3 py-2 text-white"
>
  🗑️
</button>

        </div>

      </div>

    ))

  )}
   
    <div className="mt-6 flex items-center justify-center gap-2">

      <button
        disabled={paginaAtual === 1}
        onClick={() => setPaginaAtual(paginaAtual - 1)}
        className="rounded-lg border px-4 py-2 disabled:opacity-40"
      >
        ← Anterior
      </button>

      {Array.from({ length: totalPaginas }, (_, i) => (
        <button
          key={i}
          onClick={() => setPaginaAtual(i + 1)}
          className={`rounded-lg px-4 py-2 ${
            paginaAtual === i + 1
              ? "bg-pink-500 text-white"
              : "border"
          }`}
        >
          {i + 1}
        </button>
      ))}

      <button
        disabled={paginaAtual === totalPaginas}
        onClick={() => setPaginaAtual(paginaAtual + 1)}
        className="rounded-lg border px-4 py-2 disabled:opacity-40"
      >
        Próxima →
      </button>

    </div>

</div>

        </section>
      </div>
      {abrirFormulario && (
  <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 px-4 py-8">
    <div className="mx-auto w-full max-w-3xl rounded-3xl bg-white p-8 shadow-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-black">
  {editandoId ? "🟡 Editando Produto" : "🟢 Novo Produto"}
</h2>

        <button
          type="button"
          onClick={() => setAbrirFormulario(false)}
          className="text-3xl font-black"
        >
          ×
        </button>
      </div>

      <form className="mt-8 grid gap-5" onPaste={colarImagens}>

  <input
  placeholder="Nome do produto"
  value={formulario.nome}
  onChange={(e) =>
    setFormulario({
      ...formulario,
      nome: e.target.value,
    })
  }
  className="rounded-xl border p-4"
/>

  <select
  value={formulario.categoria}
  onChange={(e) =>
    setFormulario({
      ...formulario,
      categoria: e.target.value,
    })
  }
  className="rounded-xl border p-4"
>
  <option value="">Selecione uma categoria</option>
<option value="Tecnologia">Tecnologia</option>
<option value="Celulares">Celulares</option>
<option value="Casa e Cozinha">Casa e Cozinha</option>
<option value="Jardim">Jardim</option>
<option value="Decoração">Decoração</option>
<option value="Beleza e Maquiagem">Beleza e Maquiagem</option>
<option value="Automotivo">Automotivo</option>
<option value="Esportes">Esportes</option>
<option value="Saúde e Bem-estar">Saúde e Bem-estar</option>
<option value="Alimentos e Bebidas">Alimentos e Bebidas</option>
<option value="Ferramentas">Ferramentas</option>
<option value="Moda">Moda</option>
<option value="Brinquedos">Brinquedos</option>
<option value="Infantil">Infantil</option>
<option value="Pet">Pet</option>
</select>

 <select
  value={formulario.loja}
  onChange={(e) =>
    setFormulario({
      ...formulario,
      loja: e.target.value,
    })
  }
  className="rounded-xl border p-4"
>
  <option value="Mercado Livre">Mercado Livre</option>
  <option value="Amazon">Amazon</option>
  <option value="Shopee">Shopee</option>
  <option value="Magalu">Magalu</option>
  <option value="Renner">Renner</option>
  <option value="C&A">C&A</option>
  <option value="Kabum">Kabum</option>
  <option value="Calvin Klein">Calvin Klein</option>
  <option value="Stanley">Stanley</option>
  <option value="Decolar">Decolar</option>
</select>

{formulario.loja.toLowerCase().includes("mercado livre") && (
  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
    🖐️ No Mercado Livre, o monitoramento de preço continua manual. Ao preparar, o sistema tenta preencher automaticamente nome, categoria, imagens, preço, parcelas, frete e demais dados que conseguir confirmar.
  </div>
)}

{avisoSessaoMl && (
  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
    <p>🔐 {avisoSessaoMl}</p>
    <Link
      href="/admin/economize/ml-v2"
      className="mt-2 inline-flex rounded-lg bg-red-700 px-3 py-2 text-xs font-black text-white hover:bg-red-800"
    >
      Renovar sessão do Mercado Livre →
    </Link>
  </div>
)}

<div tabIndex={0} className="rounded-2xl border-2 border-dashed border-emerald-400 bg-emerald-50 p-5 text-center outline-none focus:ring-2 focus:ring-emerald-600">
  <p className="font-black text-emerald-900">📋 Cole seus prints aqui (Ctrl + V)</p>
  <p className="mt-1 text-sm text-emerald-800">Windows + Shift + S, capture a foto e cole. A primeira vira a principal e as próximas entram na galeria.</p>
  <p role="status" className="mt-2 text-sm font-semibold text-emerald-800">{processandoPrint ? "Preparando imagem..." : `${Number(Boolean(imagem || formulario.imagem)) + imagensExtras.length + imagensGaleria.length} foto(s) no cadastro`}</p>
</div>
{(imagem || formulario.imagem) && (
  <div className="mx-auto w-48 rounded-xl border p-2 text-center">
    <p className="mb-2 text-xs font-bold">Imagem principal</p>
    {imagem ? <PreviewArquivo arquivo={imagem} /> : <img src={formulario.imagem} alt="Imagem principal" className="h-28 w-full object-contain" />}
    <button type="button" disabled={salvandoProduto || processandoPrint} onClick={() => { setImagem(null); setFormulario((atual) => ({...atual, imagem: ""})); }} className="mt-2 text-xs font-bold text-red-700">Remover principal</button>
  </div>
)}
  {imagensGaleria.length > 0 && (
  <div className="mb-6">
    <p className="mb-2 font-semibold">
      Imagens encontradas no anúncio
    </p>

    <div className="grid grid-cols-5 gap-3">
      {imagensGaleria.map((url, index) => (
        <img
          key={index}
          src={url}
          alt={`Imagem ${index + 1}`}
          className="h-24 w-24 rounded-xl border bg-white object-contain p-2"
        />
      ))}
    </div>
  </div>
)}

<input
  type="file"
  accept="image/*"
  onChange={(e) => {
    if (e.target.files?.[0]) {
      setImagem(e.target.files[0]);
    }
  }}
  className="rounded-xl border p-4"
/><div className="mt-5">
  <label className="mb-2 block font-medium">
    📸 Imagens adicionais
  </label>

  <input
    type="file"
    multiple
    accept="image/*"
    onChange={(e) =>
      setImagensExtras((atuais) => [...atuais, ...Array.from(e.target.files || [])])
    }
    className="w-full rounded-xl border p-3"
  />

  {imagensExtras.length > 0 && (
    <p className="mt-2 text-sm text-slate-600">
      {imagensExtras.length} imagem(ns) selecionada(s)
    </p>
  )}
  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
    {imagensExtras.map((arquivo, index) => (
      <div key={`${arquivo.name}-${index}`} className="rounded-xl border p-2">
        <PreviewArquivo arquivo={arquivo} />
        <div className="mt-2 flex flex-wrap justify-center gap-2 text-xs font-bold">
          <button type="button" disabled={salvandoProduto || processandoPrint} onClick={() => {
            if (!imagem && formulario.imagem) setImagensGaleria((atuais) => [formulario.imagem, ...atuais]);
            setImagem(arquivo);
            setImagensExtras((atuais) => atuais.flatMap((foto, i) => i === index ? (imagem ? [imagem] : []) : [foto]));
          }} className="text-emerald-700">Principal</button>
          <button type="button" disabled={index === 0 || salvandoProduto || processandoPrint} onClick={() => setImagensExtras((atuais) => { const copia = [...atuais]; [copia[index-1], copia[index]] = [copia[index], copia[index-1]]; return copia; })}>↑</button>
          <button type="button" disabled={index === imagensExtras.length-1 || salvandoProduto || processandoPrint} onClick={() => setImagensExtras((atuais) => { const copia = [...atuais]; [copia[index], copia[index+1]] = [copia[index+1], copia[index]]; return copia; })}>↓</button>
          <button type="button" disabled={salvandoProduto || processandoPrint} onClick={() => setImagensExtras((atuais) => atuais.filter((_, i) => i !== index))} className="text-red-700">Excluir</button>
        </div>
      </div>
    ))}
  </div>
</div>
  <div className="grid grid-cols-2 gap-4">
    <input
  type="number"
  step="0.01"
  placeholder="Preço antigo"
  value={formulario.precoAntigo}
  onChange={(e) =>
    setFormulario({
      ...formulario,
      precoAntigo: e.target.value,
    })
  }
  className="rounded-xl border p-4"
/>

    <input
  type="number"
  step="0.01"
  placeholder="Preço atual"
  value={formulario.precoAtual}
  onChange={(e) =>
    setFormulario({
      ...formulario,
      precoAtual: e.target.value,
    })
  }
  className="rounded-xl border p-4"
/>
  </div>
  <div className="grid gap-4 md:grid-cols-2">
  <input
    placeholder="Parcelamento"
    value={formulario.parcelas}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        parcelas: e.target.value,
      })
    }
    className="rounded-xl border p-4"
  />

  <label className="flex items-center gap-3 rounded-xl border p-4">
    <input
      type="checkbox"
      checked={formulario.freteGratis}
      onChange={(e) =>
        setFormulario({
          ...formulario,
          freteGratis: e.target.checked,
        })
      }
    />
    Frete grátis
  </label>

  <input
    type="number"
    step="0.1"
    placeholder="Avaliação"
    value={formulario.avaliacao}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        avaliacao: e.target.value,
      })
    }
    className="rounded-xl border p-4"
  />

  <input
    placeholder="Vendas"
    value={formulario.vendas}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        vendas: e.target.value,
      })
    }
    className="rounded-xl border p-4"
  />
</div>
<input
  placeholder="Link de afiliado"
  value={formulario.linkAfiliado}
  onChange={(e) =>
    setFormulario({
      ...formulario,
      linkAfiliado: e.target.value,
    })
  }
  className="rounded-xl border p-4"
/>

<div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
  <label className="mb-2 block font-black text-blue-950">
    🔗 Link original do produto
  </label>
  <input
    type="url"
    placeholder="https://produto.mercadolivre.com.br/..."
    value={formulario.link}
    onChange={(e) => {
      const link = e.target.value;
      setFormulario({
        ...formulario,
        link,
      });
      setLinkProdutoDireto(link);
    }}
    className="w-full rounded-xl border border-blue-200 bg-white p-4"
  />
  <p className="mt-2 text-xs font-bold text-blue-700">
    Usado pelo monitor automático para conferir e atualizar o preço. Não é o link de afiliado.
  </p>
</div>

{modoCadastro === "ia" && (
  <>
    <button
      type="button"
      onClick={prepararProdutoComIa}
      disabled={preparandoProduto}
      className="rounded-xl bg-violet-600 p-4 font-black text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {preparandoProduto
        ? "Preparando produto..."
        : "✨ Preparar Produto com IA"}
    </button>
  </>
)}

  <input
  placeholder="Cupom"
  value={formulario.cupom}
  onChange={(e) =>
    setFormulario({
      ...formulario,
      cupom: e.target.value,
    })
  }
  className="rounded-xl border p-4"
/>
<div className="flex items-center gap-3">
  <input
    type="checkbox"
    id="destaque"
    checked={formulario.destaque}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        destaque: e.target.checked,
      })
    }
    className="h-5 w-5"
  />

  <label htmlFor="destaque" className="font-medium">
    ⭐ Produto em destaque
  </label>
</div>
<div className="flex items-center gap-3">
  <input
    type="checkbox"
    id="gamer"
    checked={formulario.gamer}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        gamer: e.target.checked,
      })
    }
    className="h-5 w-5"
  />

  <label htmlFor="gamer" className="font-medium">
    🎮 Produto Gamer
  </label>
</div>
<div className="flex items-center gap-3">
  <input
    type="checkbox"
    id="temEmCasa"
    checked={formulario.temEmCasa}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        temEmCasa: e.target.checked,
      })
    }
    className="h-5 w-5"
  />

  <label
    htmlFor="temEmCasa"
    className="font-medium text-pink-600"
  >
    ❤️ O Casal tem este produto em casa
  </label>
  <div className="flex items-center gap-3">
  <input
    type="checkbox"
    id="reviewCompleta"
    checked={formulario.reviewCompleta}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        reviewCompleta: e.target.checked,
      })
    }
    className="h-5 w-5"
  />

  <label
    htmlFor="reviewCompleta"
    className="font-medium text-yellow-700"
  >
    🏆 Review completa — liberar análise
  </label>
</div>
</div>
<div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
  <h3 className="text-lg font-black text-emerald-900">
    📲 Compartilhamento no WhatsApp
  </h3>
  <p className="mt-1 text-sm leading-6 text-emerald-800">
    Opcional. Se deixar em branco, o site usa automaticamente o preço + nome do produto.
  </p>

  <label className="mt-4 block text-sm font-black text-emerald-950">
    Título para compartilhamento
  </label>
  <input
    type="text"
    maxLength={110}
    placeholder="Ex.: 🔥 R$ 121,74 • Kit 2 Refis Electrolux Acqua Pure"
    value={formulario.compartilhamentoTitulo}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        compartilhamentoTitulo: e.target.value,
      })
    }
    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white p-4"
  />
  <p className="mt-1 text-right text-xs font-bold text-emerald-700">
    {formulario.compartilhamentoTitulo.length}/110
  </p>

  <label className="mt-4 block text-sm font-black text-emerald-950">
    Descrição para compartilhamento
  </label>
  <textarea
    rows={3}
    maxLength={180}
    placeholder="Ex.: De R$ 130,90 por R$ 121,74 • Mercado Livre • Frete grátis"
    value={formulario.compartilhamentoDescricao}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        compartilhamentoDescricao: e.target.value,
      })
    }
    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white p-4"
  />
  <p className="mt-1 text-right text-xs font-bold text-emerald-700">
    {formulario.compartilhamentoDescricao.length}/180
  </p>
</div>

<div className="mt-5">
  <label className="mb-2 block font-medium">
    🎥 Vídeo da análise (YouTube)
  </label>

  <input
    type="text"
    placeholder="https://youtube.com/watch?v=..."
    value={formulario.videoUrl}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        videoUrl: e.target.value,
      })
    }
    className="w-full rounded-xl border p-3"
  />
</div>

{formulario.reviewCompleta && (
  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
    <label className="mb-2 block font-black text-amber-900">
      🛒 Link de compra do review
    </label>
    <p className="mb-3 text-sm text-amber-800">
      Cole aqui o seu link afiliado manual. Este link é independente da oferta e do monitor de preço.
    </p>
    <input
      type="url"
      placeholder="https://meli.la/... ou outro link afiliado"
      value={formulario.reviewLinkCompra}
      onChange={(e) =>
        setFormulario({
          ...formulario,
          reviewLinkCompra: e.target.value,
        })
      }
      className="w-full rounded-xl border border-amber-300 bg-white p-4"
    />
  </div>
)}

{formulario.temEmCasa && (
  <div className="rounded-2xl border border-pink-200 bg-pink-50 p-5 mt-4">
    <h3 className="text-lg font-black text-pink-700">
      ❤️ O Casal Recomenda
    </h3>

    <p className="mt-1 text-sm text-slate-600">
      Preencha apenas com a experiência real de vocês.
    </p>

    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <input
        type="number"
        min="0"
        max="10"
        step="0.1"
        placeholder="Nota do casal"
        value={formulario.notaCasal}
        onChange={(e) =>
          setFormulario({
            ...formulario,
            notaCasal: e.target.value,
          })
        }
        className="rounded-xl border border-slate-300 bg-white p-4"
      />

      <input
        type="text"
        placeholder="Tempo de uso (Ex: 8 meses)"
        value={formulario.tempoDeUso}
        onChange={(e) =>
          setFormulario({
            ...formulario,
            tempoDeUso: e.target.value,
          })
        }
        className="rounded-xl border border-slate-300 bg-white p-4"
      />
      <div className="sm:col-span-2">
        <label className="mb-2 block text-sm font-black text-slate-700">
          📅 Data de início de uso
        </label>
        <input
          type="date"
          value={formulario.dataInicioUso}
          onChange={(e) =>
            setFormulario({
              ...formulario,
              dataInicioUso: e.target.value,
            })
          }
          className="w-full rounded-xl border border-slate-300 bg-white p-4"
        />
        <p className="mt-2 text-xs text-slate-500">
          Se preenchida, o tempo de uso passa a ser calculado automaticamente mês a mês.
        </p>
      </div>
    </div>

    <textarea
      rows={4}
      placeholder="Opinião do casal"
      value={formulario.opiniaoCasal}
      onChange={(e) =>
        setFormulario({
          ...formulario,
          opiniaoCasal: e.target.value,
        })
      }
      className="mt-4 w-full rounded-xl border border-slate-300 bg-white p-4"
    />

    <textarea
      rows={3}
      placeholder="Pontos positivos (um por linha)"
      value={formulario.pontosPositivos}
      onChange={(e) =>
        setFormulario({
          ...formulario,
          pontosPositivos: e.target.value,
        })
      }
      className="mt-4 w-full rounded-xl border border-slate-300 bg-white p-4"
    />

    <textarea
      rows={3}
      placeholder="Pontos negativos (um por linha)"
      value={formulario.pontosNegativos}
      onChange={(e) =>
        setFormulario({
          ...formulario,
          pontosNegativos: e.target.value,
        })
      }
      className="mt-4 w-full rounded-xl border border-slate-300 bg-white p-4"
    />
  </div>
)}
<div className="flex items-center gap-3">
  <input
    type="checkbox"
    id="ativo"
    checked={formulario.ativo}
    onChange={(e) =>
      setFormulario({
        ...formulario,
        ativo: e.target.checked,
      })
    }
    className="h-5 w-5"
  />

  <label htmlFor="ativo" className="font-medium">
    Produto ativo
  </label>
</div>
  <button
  type="button"
   onClick={executarSalvamentoProduto}
   disabled={salvandoProduto || processandoPrint}
    className="rounded-xl bg-pink-500 p-4 font-black text-white hover:bg-pink-600"
>
    {salvandoProduto
  ? "⏳ Salvando..."
  : editandoId
    ? "💾 Salvar Alterações"
    : "➕ Cadastrar Produto"}
    </button>

</form>
    </div>
  </div>
)}

<CadastroModal
  aberto={abrirModalCadastro}
  aoFechar={() => setAbrirModalCadastro(false)}
  aoEscolherIa={() => {
    limparFormularioProduto();
    setModoCadastro("ia");
    setAbrirModalCadastro(false);
    setAbrirFormulario(true);
  }}
  aoEscolherManual={() => {
    limparFormularioProduto();
    setModoCadastro("manual");
    setAbrirModalCadastro(false);
    setAbrirFormulario(true);
  }}
/>

</main>
);
}