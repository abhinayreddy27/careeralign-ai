FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates nodejs npm \
    libgraphite2-3 libfontconfig1 libfreetype6 libharfbuzz0b libicu72 libssl3 zlib1g \
    && rm -rf /var/lib/apt/lists/*

# Install Tectonic (x86_64)
ARG TECTONIC_VERSION=0.15.0
RUN curl -fsSL "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/tectonic-${TECTONIC_VERSION}-x86_64-unknown-linux-gnu.tar.gz" \
    | tar -xz -C /usr/local/bin \
    && tectonic --version

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./

RUN useradd -m -u 1001 compiler
USER compiler
ENV HOME=/home/compiler

# Pre-warm Tectonic format, font sizes/styles, and package cache as the non-root compiler user
RUN mkdir -p /tmp/prewarm && printf '%s\n' \
  '\documentclass[letterpaper,10pt]{article}' \
  '\usepackage{latexsym}' \
  '\usepackage[empty]{fullpage}' \
  '\usepackage{titlesec}' \
  '\usepackage{xcolor}' \
  '\usepackage{enumitem}' \
  '\usepackage[hidelinks]{hyperref}' \
  '\usepackage{fancyhdr}' \
  '\usepackage[english]{babel}' \
  '\usepackage{tabularx}' \
  '\usepackage[margin=14mm]{geometry}' \
  '\usepackage[scaled]{helvet}' \
  '\usepackage{amsmath,amsfonts,amssymb,graphicx,url}' \
  '\definecolor{accent}{RGB}{30,58,138}' \
  '\titleformat{\section}{\vspace{-4pt}\scshape\raggedright\large\color{accent}}{}{0em}{}[\color{accent}\titlerule]' \
  '\begin{document}' \
  '\newcommand{\sample}{Aa0\textbar\textbullet}' \
  '{\tiny \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textsf{\sample} \texttt{\sample}}' \
  '{\scriptsize \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textsf{\sample} \texttt{\sample}}' \
  '{\footnotesize \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textsf{\sample} \texttt{\sample}}' \
  '{\small \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textbf{\textit{\sample}} \textbf{\textsc{\sample}} \textsf{\sample} \texttt{\sample}}' \
  '{\normalsize \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textbf{\textit{\sample}} \textbf{\textsc{\sample}} \textsf{\sample} \texttt{\sample}}' \
  '{\large \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textbf{\textit{\sample}} \textbf{\textsc{\sample}} \textsf{\sample} \texttt{\sample}}' \
  '{\Large \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textsf{\sample}}' \
  '{\LARGE \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textsf{\sample}}' \
  '{\huge \sample \textbf{\sample} \textit{\sample} \textsc{\sample} \textsf{\sample}}' \
  '{\Huge \sample \textbf{\sample} \textit{\sample} \textbf{\textsc{\sample}} \textsf{\sample}}' \
  '\section{Experience}' \
  '\small CloudScale $|$ \href{https://example.com}{Link}' \
  '{\tiny $\Box$} {\scriptsize $\Box$} {\footnotesize $\Box$} {\small $\Box$} {\normalsize $\Box$} {\large $\Box$} {\Large $\Box$}' \
  '\begin{itemize}[leftmargin=0.15in, label={}]\item \begin{tabular*}{0.97\textwidth}[t]{l@{\extracolsep{\fill}}r}\textbf{Org} & 2024 \\ \textit{\small Role} & \textit{\small City}\end{tabular*} \begin{itemize}\item \small Bullet item \begin{itemize}\item Nested\end{itemize}\end{itemize}\end{itemize}' \
  '\begin{tabular*}{0.97\textwidth}{l@{\extracolsep{\fill}}r}A & B\end{tabular*}' \
  '\end{document}' > /tmp/prewarm/main.tex \
  && tectonic -X compile /tmp/prewarm/main.tex --outdir /tmp/prewarm --untrusted \
  && printf '%s\n' \
  '\documentclass[a4paper,11pt]{article}' \
  '\usepackage{latexsym,titlesec,xcolor,enumitem,fancyhdr,tabularx}' \
  '\usepackage[hidelinks]{hyperref}' \
  '\usepackage[english]{babel}' \
  '\usepackage[margin=15mm]{geometry}' \
  '\usepackage[scaled]{helvet}' \
  '\renewcommand{\familydefault}{\sfdefault}' \
  '\begin{document}' \
  '{\small A {\textbf{B}} {\textit{C}}} {\normalsize D \textbf{E} \textit{F}} {\large G} {\Huge \textbf{H}}' \
  '\begin{itemize}[leftmargin=0.15in, label={}]\item Outer $\Box$ \begin{itemize}\item Inner\end{itemize}\end{itemize}' \
  '\end{document}' > /tmp/prewarm/a4.tex \
  && tectonic -X compile /tmp/prewarm/a4.tex --outdir /tmp/prewarm --untrusted \
  && printf '%s\n' \
  '\documentclass[letterpaper,12pt]{article}' \
  '\usepackage[margin=14mm]{geometry}' \
  '\begin{document}' \
  '{\small A} {\normalsize B} {\large C} {\Huge D}' \
  '\end{document}' > /tmp/prewarm/p12.tex \
  && tectonic -X compile /tmp/prewarm/p12.tex --outdir /tmp/prewarm --untrusted \
  && tectonic -X compile /tmp/prewarm/main.tex --outdir /tmp/prewarm --untrusted -C \
  && tectonic -X compile /tmp/prewarm/a4.tex --outdir /tmp/prewarm --untrusted -C \
  && rm -rf /tmp/prewarm

EXPOSE 4001
CMD ["node", "server.js"]
