% bmt.cls — kelas dokumen "Belajar Matematika Terapan" (T04)
% Dipakai oleh modul materi (P1-M1, ...) dan Cek Cepat.
%
% Penanda:
%   \begin{catat}[judul] ... \end{catat}        masuk buku catatan (definisi, teorema, rumus inti)
%   \begin{baca}[judul] ... \end{baca}          cukup dibaca (intuisi, motivasi, contoh)
%   \begin{kerjakan} ... \end{kerjakan}         kerjakan di kertas sebelum lanjut membaca
%   \begin{bukti}[ide] ... \end{bukti}          bukti; argumen opsional = ide bukti satu kalimat
% Latihan:
%   \begin{soal}{L1}{10} ... \end{soal}         tingkat L1–L4, estimasi menit
% Kunci (di akhir PDF yang sama):
%   \bagiankunci  lalu  \begin{jawab}{soal:label} ... \end{jawab}
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{bmt}[2026/12/12 Belajar Matematika Terapan]
\LoadClass[11pt,a4paper]{article}

\RequirePackage[T1]{fontenc}
\RequirePackage[utf8]{inputenc}
\RequirePackage[provide=*,indonesian]{babel}
\RequirePackage{mathpazo}
\RequirePackage[scaled=0.92]{helvet}
\RequirePackage{microtype}
\RequirePackage[a4paper,margin=2.3cm,headheight=14pt]{geometry}
\RequirePackage{amsmath,amssymb,amsthm,mathtools}
\RequirePackage{enumitem,booktabs,array,multicol}
\RequirePackage[dvipsnames,svgnames]{xcolor}
\RequirePackage[most]{tcolorbox}
\RequirePackage{tikz,pgfplots}
\pgfplotsset{compat=1.17}
\RequirePackage{fancyhdr,lastpage}
\RequirePackage{titlesec}
\RequirePackage[hidelinks]{hyperref}

% ---------- palet (selaras dengan video Manim) ----------
\definecolor{bmtBiru}{HTML}{0369A1}
\definecolor{bmtBiruMuda}{HTML}{E0F2FE}
\definecolor{bmtAbu}{HTML}{475569}
\definecolor{bmtAbuMuda}{HTML}{F1F5F9}
\definecolor{bmtKuning}{HTML}{B45309}
\definecolor{bmtKuningMuda}{HTML}{FEF3C7}
\definecolor{bmtHijau}{HTML}{15803D}
\definecolor{bmtHijauMuda}{HTML}{DCFCE7}
\definecolor{bmtMerah}{HTML}{B91C1C}

\setlength{\parindent}{0pt}
\setlength{\parskip}{0.55em}
\setlist{itemsep=0.2em,topsep=0.3em}

% ---------- judul bagian ----------
\titleformat{\section}{\sffamily\Large\bfseries\color{bmtBiru}}{\thesection}{0.6em}{}
\titleformat{\subsection}{\sffamily\large\bfseries\color{bmtAbu}}{\thesubsection}{0.6em}{}
\titlespacing*{\section}{0pt}{1.4em}{0.5em}
\titlespacing*{\subsection}{0pt}{1.1em}{0.3em}

% ---------- metadata ----------
\newcommand{\kode}[1]{\def\bmt@kode{#1}}
\newcommand{\judulmateri}[1]{\def\bmt@judul{#1}}
\newcommand{\jenis}[1]{\def\bmt@jenis{#1}}
\newcommand{\estimasi}[1]{\def\bmt@estimasi{#1}}
\newcommand{\dipakaidi}[1]{\def\bmt@dipakai{#1}}
\newcommand{\jadwal}[1]{\def\bmt@jadwal{#1}}
\kode{??}\judulmateri{??}\jenis{}\estimasi{}\dipakaidi{}\jadwal{}

\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0.4pt}
\fancyhead[L]{\sffamily\small\color{bmtAbu}\bmt@kode\ \textbullet\ \bmt@judul}
\fancyhead[R]{\sffamily\small\color{bmtAbu}Belajar Matematika Terapan}
\fancyfoot[C]{\sffamily\small\color{bmtAbu}\thepage\,/\,\pageref{LastPage}}
\fancypagestyle{plain}{\fancyhf{}\renewcommand{\headrulewidth}{0pt}%
  \fancyfoot[C]{\sffamily\small\color{bmtAbu}\thepage\,/\,\pageref{LastPage}}}

% ---------- sampul ringkas ----------
\newcommand{\sampul}{%
  \thispagestyle{plain}%
  \begin{tcolorbox}[enhanced,colback=bmtBiru,colframe=bmtBiru,coltext=white,arc=2mm,
    left=6mm,right=6mm,top=5mm,bottom=5mm]
    {\sffamily\small BELAJAR MATEMATIKA TERAPAN\ \textbullet\ \bmt@jenis\par}
    \vspace{2mm}
    {\sffamily\bfseries\huge \bmt@kode\par}
    \vspace{1mm}
    {\sffamily\Large \bmt@judul\par}
  \end{tcolorbox}
  \vspace{1mm}
  {\sffamily\small
  \begin{tabular}{@{}>{\color{bmtAbu}}l@{\quad}p{0.74\linewidth}@{}}
    \ifx\bmt@jadwal\@empty\else Jadwal & \bmt@jadwal\\\fi
    \ifx\bmt@estimasi\@empty\else Estimasi & \bmt@estimasi\\\fi
    \ifx\bmt@dipakai\@empty\else Dipakai di & \bmt@dipakai\\\fi
  \end{tabular}}
  \par\medskip
}

% ---------- legenda penanda ----------
\newcommand{\legenda}{%
  \begin{tcolorbox}[colback=white,colframe=bmtAbu!40,boxrule=0.4pt,arc=1mm,
    left=3mm,right=3mm,top=2mm,bottom=2mm,fontupper=\small]
  \textbf{Cara memakai modul ini.}
  \textcolor{bmtBiru}{\sffamily\bfseries CATAT} = salin ke buku catatan (setelah paham, bukan sambil membaca).
  \textcolor{bmtAbu}{\sffamily\bfseries BACA} = cukup dibaca untuk intuisi.
  \textcolor{bmtKuning}{\sffamily\bfseries KERJAKAN} = berhenti, kerjakan di kertas, baru lanjut.
  Urutan: modul $\to$ tutup PDF, tulis \emph{Ringkasan untuk buku catatan} dari ingatan $\to$ latihan $\to$ cocokkan dengan kunci.
  \end{tcolorbox}}

% ---------- kotak penanda ----------
\newcounter{catat}[section]
\renewcommand{\thecatat}{\thesection.\arabic{catat}}
\newtcolorbox{catat}[1][]{code={\refstepcounter{catat}},enhanced,breakable,colback=bmtBiruMuda,colframe=bmtBiru,
  boxrule=0.6pt,arc=1.5mm,left=3mm,right=3mm,top=4mm,bottom=2mm,before skip=4mm,
  title={\sffamily\bfseries\small CATAT\ \thecatat\ifx\relax#1\relax\else\ \textbullet\ #1\fi},
  coltitle=white,colbacktitle=bmtBiru,attach boxed title to top left={yshift=-2mm,xshift=3mm},
  boxed title style={arc=1mm,boxrule=0pt}}

\newtcolorbox{baca}[1][]{enhanced,breakable,colback=bmtAbuMuda,colframe=bmtAbuMuda,
  borderline west={2.5pt}{0pt}{bmtAbu},arc=0mm,left=4mm,right=3mm,top=2mm,bottom=2mm,
  fontupper=\normalsize,
  before upper={{\sffamily\bfseries\small\color{bmtAbu}BACA\ifx\relax#1\relax\else\ \textbullet\ #1\fi}\par\smallskip}}

\newcounter{kerjakan}
\newtcolorbox{kerjakan}{enhanced,breakable,colback=bmtKuningMuda,colframe=bmtKuning,
  boxrule=0.6pt,arc=1.5mm,left=3mm,right=3mm,top=2mm,bottom=2mm,
  before upper={\refstepcounter{kerjakan}{\sffamily\bfseries\small\color{bmtKuning}KERJAKAN \thekerjakan}\quad}}

% ---------- bukti ----------
\renewenvironment{proof}[1][\proofname]{\par\textit{#1.}\ }{\hfill$\blacksquare$\par}
\newenvironment{bukti}[1][]{\par\smallskip
  {\sffamily\bfseries\small\color{bmtHijau}BUKTI}\ifx\relax#1\relax\else\quad
  {\small\itshape Ide: #1}\fi\par\nopagebreak}{\hfill$\blacksquare$\par\smallskip}

% ---------- prasyarat, target, ringkasan ----------
\newenvironment{prasyarat}{\begin{tcolorbox}[colback=white,colframe=bmtHijau,boxrule=0.6pt,arc=1.5mm,
  title={\sffamily\bfseries\small CEK PRASYARAT (5 menit)},colbacktitle=bmtHijau,coltitle=white,
  left=3mm,right=3mm]\begin{enumerate}[leftmargin=*]}{\end{enumerate}\end{tcolorbox}}

\newenvironment{target}{\begin{tcolorbox}[colback=white,colframe=bmtBiru,boxrule=0.6pt,arc=1.5mm,
  title={\sffamily\bfseries\small TARGET: setelah materi ini kamu bisa, tanpa melihat PDF\ldots},
  colbacktitle=bmtBiru,coltitle=white,left=3mm,right=3mm]\begin{enumerate}[leftmargin=*,label=\arabic*.]}%
  {\end{enumerate}\end{tcolorbox}}

\newenvironment{ringkasan}{\clearpage\section*{Ringkasan untuk buku catatan}
  \addcontentsline{toc}{section}{Ringkasan untuk buku catatan}
  \textit{Tutup PDF. Tulis ulang butir-butir ini dari ingatan, lalu buka lagi halaman ini untuk mencocokkan.
  Yang lupa ditandai, diulang besok sebelum materi berikutnya.}
  \begin{enumerate}[label=\textbf{R\arabic*.},leftmargin=*]}{\end{enumerate}}

% ---------- latihan bertingkat ----------
\newcommand{\bmt@lvl}[1]{%
  \ifcase#1\or\colorbox{bmtHijauMuda}{\sffamily\scriptsize\bfseries L1 mekanis}%
  \or\colorbox{bmtBiruMuda}{\sffamily\scriptsize\bfseries L2 konseptual}%
  \or\colorbox{bmtKuningMuda}{\sffamily\scriptsize\bfseries L3 bukti}%
  \or\colorbox{bmtAbuMuda}{\sffamily\scriptsize\bfseries L4 pemodelan}\fi}
\newcommand{\bagianlatihan}{\clearpage\section*{Latihan bertingkat}
  \addcontentsline{toc}{section}{Latihan bertingkat}
  \textit{Kerjakan di kertas, tanpa membuka modul. L1 boleh dilewati bila semua KERJAKAN tadi benar.
  Estimasi waktu ada di samping nomor; jauh melebihi estimasi = tanda perlu mengulang bagian terkait.}\par}
\newcounter{soal}
\newenvironment{soal}[2]{\par\medskip\refstepcounter{soal}%
  \noindent{\sffamily\bfseries Soal \thesoal}\quad\bmt@lvl{#1}\quad{\sffamily\scriptsize\color{bmtAbu}$\pm$#2 menit}\par\nopagebreak}{\par}

% ---------- kunci (akhir PDF yang sama) ----------
\newcommand{\bagiankunci}[1][Kunci dan pembahasan]{\clearpage
  \begin{tcolorbox}[colback=bmtMerah!8,colframe=bmtMerah,boxrule=0.6pt,arc=1.5mm]
  {\sffamily\bfseries\color{bmtMerah} BERHENTI.} Halaman berikutnya berisi kunci. Buka hanya setelah semua soal
  dikerjakan (atau macet lebih dari 2$\times$ estimasi waktunya).
  \end{tcolorbox}\clearpage
  \section*{#1}\addcontentsline{toc}{section}{#1}}
\newenvironment{jawab}[1]{\par\medskip\noindent{\sffamily\bfseries\color{bmtHijau}Jawaban #1}\par\nopagebreak}{\par}

% ---------- notasi ----------
\newcommand{\R}{\mathbb{R}}
\newcommand{\N}{\mathbb{N}}
\newcommand{\Z}{\mathbb{Z}}
\newcommand{\Q}{\mathbb{Q}}
\newcommand{\xbar}{\bar{x}}
\DeclareMathOperator{\Var}{Var}
\DeclareMathOperator{\med}{med}
\newcommand{\abs}[1]{\left\lvert #1\right\rvert}
\newcommand{\set}[1]{\left\{ #1 \right\}}

% Angka kunci jawaban (U08d): \kunci{nama}{tampil} hanya mencetak "tampil". Cek mesin mencocokkan
% teks itu dengan keluaran kunci.ts di folder modul (`node otomasi/dist/main.js kunci <KODE>`).
\newcommand{\kunci}[2]{#2}

% Rujukan dari unit/<id>.toml: runner menulis rujukan.tex di folder modul dan bagian ini mencetaknya
% sesudah kunci jawaban (U08c). Kompilasi tanpa runner tetap jalan, hanya tanpa Rujukan.
\AtEndDocument{\IfFileExists{rujukan.tex}{\input{rujukan.tex}}{}}

\endinput
