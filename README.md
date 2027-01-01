# Sebastiano, il chiattillo casertano

Sito per l’analisi ironica delle chat con la voce di Sebastiano, il chiattillo casertano. Interfaccia originale in pixel art, caricamento TXT o ZIP WhatsApp Android/iOS, tre intensità di ironia, report con citazioni verificate, dati, grafici e download PDF/TXT. La demo usa una chat inventata dichiarata come tale.

## Stato e report approfondito

L'AI è configurata su Sites tramite un segreto runtime. Il report include dati calcolati dal parser, quattro grafici, una tabella con tutti i partecipanti, temi, schede dei partecipanti principali, valutazioni soggettive motivate, osservazioni, scambi originali e consigli. Tutti i riferimenti AI sono risolti sul server con ID di messaggio reali; l'AI non riscrive il testo degli estratti.

Il lettore può indicare il tipo di rapporto, il proprio nome fra i partecipanti e una domanda. Il tono resta pungente lungo tutto il report, con apertura scomoda, evoluzione documentata, ipotesi alternative, segnali, due frasi proposte e verdetto finale. Citazioni e periodi sono risolti dai messaggi originali. La palette combina verde, corallo, prugna e giallo, conservando le immagini pixel art e i caratteri normali.

Il sito di revisione è privato. Prima di aprire il servizio al pubblico servono autenticazione o controllo accessi, una quota persistente delle analisi e delle spese, e le informazioni privacy del titolare effettivo. Il budget interno della lettura AI e quello di 9.000 token di output riducono il costo per richiesta ma NON costituiscono un tetto mensile di spesa. Le esportazioni vengono accettate intere entro le protezioni di memoria e dimensione del servizio, senza chiedere tagli manuali a 60.000 caratteri. Le analisi approfondite possono consumare più token rispetto alla prima versione breve.

Il download PDF è generato interamente nel browser, senza una nuova chiamata AI, con font Unicode locale e grafici vettoriali. Include le sezioni del report, i dati dei grafici, gli estratti e la metodologia. I simboli emoji non supportati nel PDF sono esplicitamente sostituiti dall'etichetta [emoji]; nessun font pixel viene usato per il testo. È disponibile anche l'esportazione TXT.

Le statistiche temporali sono basate solo sulle date leggibili. La mediana fra interventi non è un tempo di lettura né una misura certa di risposta. Le aperture osservate sono definite da pause di almeno 6 ore. In assenza di date, grafici temporali e intervalli sono dichiarati non disponibili. Sono indicate le percentuali arrotondate, la copertura temporale e le righe non attribuite. Le schede AI riguardano fino a 6 partecipanti principali; la tabella contiene tutti i partecipanti.

## Sviluppo

Node.js 22.13 o superiore. Dipendenze bloccate in package-lock.json.

    npm ci --ignore-scripts
    npm run dev

Per lavorare con il progetto Sites usare i suoi helper di installazione e build. Per il server autonomo seguire il percorso qui sotto.

## Server autonomo: Netsons Node.js, AWS e Google Cloud

    npm run build:selfhost
    OPENAI_API_KEY=<configurata-in-modo-sicuro> node .next/standalone/server.js

Il comando di build crea un bundle Next.js autonomo, includendo public e .next/static. Trasferire il contenuto di .next/standalone all'hosting, impostare le variabili dall'area riservata dell'hosting e avviare server.js. PORT e HOSTNAME sono le variabili standard del server Next.js. Non inserire chiavi nella riga di comando su un server condiviso: usare il gestore segreti o il pannello delle variabili dell'hosting. La riga qui sopra mostra soltanto il nome della variabile, non una chiave reale.

- Netsons: serve un piano con applicazioni Node.js, versione compatibile e possibilità di eseguire un server persistente. Verificare con il provider la compatibilità del bundle Next.js/Passenger, i timeout e la configurazione delle variabili prima di acquistare. Non è una distribuzione per hosting solo PHP.
- AWS: bundle Node.js su Lightsail/EC2, oppure Docker su un servizio container. Configurare reverse proxy HTTPS, accessi e manutenzione del sistema.
- Google Cloud Run: costruire l'immagine con il Dockerfile; impostare OPENAI_API_KEY come segreto e mantenere il servizio con accessi limitati finché non sono attivi i controlli di consumo. L'app ascolta sulla porta PORT, di default 8080 nell'immagine.

Il percorso standalone viene verificato separatamente dal deployment Worker di Sites. Nessun deployment sugli account Netsons, AWS o Google dell'utente è stato effettuato.

## Configurazione AI

OPENAI_API_KEY: segreto lato server. OPENAI_MODEL: predefinito gpt-5.4-mini. L'app chiama l'endpoint Responses di OpenAI senza strumenti aggiuntivi, con store:false e ragionamento disattivato. Cambiare modello richiede verificare il supporto di reasoning.effort:none e dello schema JSON. Il prompt originale si trova in lib/sebastiano.ts e la demo, caricata solo su richiesta, in lib/demo.ts; le metriche e il parser in lib/analytics.ts, lo schema e la risoluzione delle fonti in lib/report-schema.ts, la chiamata server in app/api/analyze/route.ts, il PDF in lib/pdf-report.ts.

Il database conserva sintesi generali dei risultati, feedback e schede culturali anonimizzate; non conserva file caricati o report completi. Il tema scelto è salvato in localStorage. Il testo vive nella pagina e nella memoria necessaria alla richiesta; il fornitore AI e l'hosting applicano le loro politiche di conservazione e i log tecnici. store:false non equivale a zero data retention. I font sono richiesti a Google Fonts, senza invio del testo della chat. Per una distribuzione senza richieste a Google usare font locali o di sistema.

Sono supportati TXT e ZIP esportati da WhatsApp senza media. Audio, immagini e PDF non sono formati di caricamento supportati. Il parser ignora gli avvisi di sistema più comuni; messaggi con formati insoliti possono richiedere testo Nome: messaggio. Nessuna diagnosi o pretesa di conoscere le intenzioni reali delle persone.

## Verifiche

    npm run test:core
    npm run test:pdf
    npm run test:learning
    npm run test:admin
    npx tsc --noEmit
    npm run build:selfhost

Il test API usa un fornitore simulato: nessun costo AI. La verifica manuale nel browser copre caricamento della demo, conteggi, report e svuotamento.

## Edizione pixel e hosting Sites

La distribuzione principale resta su Sites; il percorso Node.js autonomo è un'opzione di esportazione. La grafica usa un'illustrazione pixel art originale generata per Sebastiano, icone geometriche a pixel e controlli con bordi netti. File grafico: public/sebastiano-pixel.webp.

Un dominio personalizzato può essere associato al progetto Sites e verificato tramite i record DNS restituiti dal servizio. La registrazione del dominio e la gestione DNS restano presso il registrar scelto. L'associazione di un dominio non cambia il pubblico del sito e non attiva il motore AI. L'anteprima resta privata finché non viene richiesta una modifica del pubblico.


## Home, analisi e temi

La home presenta Sebastiano, scene immaginarie pixel art ispirate a via Ferrante e corso Trieste, esempi inventati e FAQ. Il caricamento e il report sono esclusivamente su `/analisi`; `/analisi?demo=1` apre l’esempio fisso. Non si persistono chat o report nel browser. Il tema scelto (Corallo e pistacchio / Notte al bar) è l’unica preferenza conservata in localStorage. La selezione è condivisa fra pagine.

Il PDF usa una copertina illustrata con l’immagine di Sebastiano, testata editoriale, URL del sito e link cliccabili, intestazioni colorate e richiami di pubblicazione a piè di pagina. È sempre chiaro per la stampa indipendentemente dal tema del sito. Nessuna nuova chiamata AI per esportarlo.

I riferimenti casertani nel prompt sono paragoni comici, mai fatti attribuiti ai partecipanti in assenza di prove. Il modello API configurato resta invariato; nessun servizio o modello open-weight è stato aggiunto.


## Caricamento e adattamento delle esportazioni

La pagina `/analisi` presenta il solo caricamento TXT/ZIP. Quattro finestre native chiedono rapporto, identità/domanda facoltativa, tono e conferma finale. Nessun testo viene inviato prima della conferma. La demo non chiama l’AI.

Il server accetta fino a 8 MiB di testo; la richiesta JSON ha un limite separato per gli escape. È una protezione di risorse, non un tetto editoriale pubblicizzato. Gli ZIP vengono aperti sul dispositivo: solo un TXT, media ignorati, controllo sulle dimensioni dichiarate prima della decompressione. File ambigui o illeggibili danno un errore chiaro.

`selectSource` conserva ID originali e seleziona sequenze distribuite in 24 fasce di posizione nell’esportazione, parte finale e contesto del lettore, senza selezione per parole romantiche o risultati attesi. Il budget dei messaggi serializzati è interno. I messaggi individuali molto lunghi possono essere abbreviati e vengono marcati. Le statistiche sono calcolate sull’intero testo dal server. Il report, TXT e PDF dichiarano quanti messaggi/sequenze ha ricevuto l’AI: non si dichiara lettura integrale di un campione. Fonti e scambi fuori selezione vengono respinti. La copertura non garantisce di cogliere ogni svolta.

Il nuovo marchio combina un’icona originale di Sebastiano in fumetto pixel art con nome ed epiteto affiancati e di pari corpo tipografico. Le parole rimangono testo normale accessibile, non font pixel.


## Valutazioni, risultati e memoria persistente

D1 (`DB`) conserva ricevute casuali delle analisi (ID, categoria, data), voto 1–5, identificatori di fino a tre indicazioni predefinite, conteggi e schede generali d’esperienza. Le schede contengono schema osservato, interpretazione condizionale, spiegazione alternativa e criterio da verificare in futuro, più il numero di riferimenti esistenti nel campione. Non sono tracce di ragionamento interno. Sono formulate dall’AI insieme al report, non ricostruzioni di chat mancanti.

Il server accetta una scheda solo se ha almeno due riferimenti reali nella selezione e rispetta limiti di testo e filtri su nomi dei partecipanti, contatti, cifre, citazioni e istruzioni sospette. Il modello deve astenersi da schede su temi sensibili o impossibili da generalizzare. Non è una garanzia di anonimizzazione: il servizio non conserva il file o citazioni originali, ma sintesi generali dei risultati. Le condizioni sono spiegate nella conferma prima dell’analisi. I risultati precedenti a questa pubblicazione non vengono recuperati retroattivamente.

Le ricevute nascono solo dopo un report AI completato. La demo non emette ricevute e non può votare. `/api/feedback` verifica origine, dimensione, voto, categorie e ricevuta valida. Un report ammette un solo voto; salvataggio, incremento delle lezioni e aggiornamento della scheda sono nella stessa transazione D1. Non ci sono istruzioni libere dei visitatori nel prompt: le indicazioni di stile sono un catalogo del codice.

Prima di una nuova analisi si recuperano fino a cinque indicazioni di metodo/tono pertinenti e fino a tre esperienze della categoria o generali. Le preferenze di tono opposte si compensano. Le schede AI non valutate valgono soltanto come ipotesi da controllare e sono inserite nei dati, non nelle istruzioni autorevoli. Voti 4–5 segnalano utilità/apprezzamento, non verità; voti 1–2 mettono la scheda in discussione e la escludono dalle richieste successive. Richiedere più equilibrio impedisce di promuovere automaticamente una scheda a favorita. Tono corrente, istruzioni di base e fonti restano prioritari.

`/amministrazione` mostra conteggi, ultime dodici schede comportamentali e repertorio culturale da revisionare. Richiede account ChatGPT autorizzato, nome utente e password; al primo accesso si scelgono le credenziali. Le installazioni con password già impostata chiedono di scegliere il nome utente dopo aver verificato la password esistente. Ogni campo password include il comando Mostra/Nascondi; `/memoria` reindirizza alla pagina riservata e le API verificano la sessione prima di restituire dati. È memoria applicativa, non fine-tuning né aggiornamento dei pesi del modello. Non vengono memorizzati report completi, identità, email o IP. L’analisi continua se la memoria è indisponibile, ma il sito non dichiara falsamente che una scheda o un voto siano stati salvati. Il salvataggio e il recupero non comportano ulteriori chiamate AI; la generazione della scheda aggiunge una piccola parte all’output della richiesta esistente.

L’audience resta privata. Le migrazioni Drizzle sono schema-only, versionate e applicate in preview; Sites le applica in produzione durante la pubblicazione. I dati D1 persistono tra sessioni e pubblicazioni.

La raccolta culturale è automatica per ogni analisi completata, con sintesi anonimizzate e senza citazioni testuali: solo le schede approvate dagli amministratori vengono recuperate nelle nuove letture. Per accesso, schema, revisione e limiti vedere [la documentazione tecnica](docs/admin-cultural-memory.md).

Il pannello amministrativo include il totale delle analisi completate registrate, calcolato sulle ricevute già persistite. Nessun contatore è esposto al pubblico.

## Struttura alleggerita

La demo e il componente del report si caricano soltanto quando servono; il parser riutilizza i messaggi già letti. Il generatore PDF rimane su richiesta e il lettore ZIP carica fflate soltanto per gli archivi. Sono rimossi i componenti del modello iniziale e le dipendenze senza utilizzatori. Le API condividono la lettura JSON con limiti di dimensione e rifiutano oggetti malformati prima di elaborare la chat. Nessuna migrazione di database esistente è modificata.

La persistenza e l’area amministrativa dell’attuale versione usano D1 e l’identità attestata da Sites. Un hosting Node.js autonomo richiede l’adattamento di questi servizi e dei controlli d’identità: il bundle standalone non sostituisce automaticamente D1 o l’autenticazione di Sites. Il manifest `.openai/hosting.json` identifica il sito originale: per una nuova istanza Sites usare un nuovo progetto e le proprie risorse.

### Beta pubblica: 300 upload condivisi

La barra sotto l’header legge `/api/beta` senza cache e aggiorna la disponibilità ogni 15 secondi, al ritorno sulla pagina e dopo un’analisi. Il numero è globale, non legato al dispositivo. La migrazione `0003` aggiunge il registro tecnico `beta_uploads`: il periodo beta parte da 300 posti, senza sottrarre le analisi precedenti.

Una richiesta valida e confermata riserva atomicamente un posto prima della chiamata AI. A report completato la prenotazione diventa definitiva; errori e richieste non valide non consumano posti. Una richiesta ripetuta con lo stesso `Idempotency-Key` non avvia una seconda analisi. Le prenotazioni rimaste interrotte scadono dopo 10 minuti; quelle completate persistono. Nessun testo di chat, report, nome, email o IP entra in questo registro. A zero, l’API respinge nuove analisi prima di chiamare l’AI e l’esempio rimane disponibile. Se il database non risponde, l’API blocca nuove analisi e la barra segnala l’indisponibilità.

Verifiche: `npm run test:beta` include richieste parallele e un test con Workers e D1 sull’ultimo posto disponibile.

### Privacy, cookie e tag Google condiviso

CookieConsent 3.3.1 (orestbida/cookieconsent, MIT) è incluso localmente. Il componente condiviso avvia GTM-KND768L4 soltanto dopo consenso Analytics (basic consent mode); nessuno script Google è nel markup iniziale. Pubblicità e Google Signals restano disattivati. Rifiuto e accettazione hanno pari rilievo. La scelta dura 183 giorni, condivisa fra dominio principale e www. Il link Preferenze cookie è nel footer di ogni pagina. La revoca pulisce i cookie GA e ricarica per scaricare gli script già eseguiti: l’interfaccia avvisa di salvare prima il report.

Privacy e Cookie policy hanno pagine separate `/privacy-policy` e `/cookie-policy`, con titolare, flusso API OpenAI store:false, memoria generale e valutazioni, quota beta e durate effettive. Non dichiarano conservazione zero presso i fornitori, né una scadenza automatica per i record senza TTL. La conferma AI nel caricamento è indipendente dai cookie. Ogni nuova pagina eredita banner e footer dal layout. Non aggiungere copie del tag Google nelle singole pagine e non inviare chat o report al dataLayer.

La configurazione del contenitore Google e della proprietà Analytics resta esterna al repository: verificare lì conservazione dati, eventi automatici ed eventuali modifiche ai tag. Se cambiano finalità o fornitori aggiornare le informative e la revisione del consenso.

### Anteprima social

Il layout condiviso espone Open Graph e Twitter Card con immagine pubblica JPEG 1200×630 `/sebastiano-social.jpg`, titolo e descrizione. La home ha URL canonico assoluto; le informative hanno URL propri. WhatsApp può mantenere una cache delle anteprime già generate. Non usare il report né nomi dei partecipanti nei metadati social.

Verifiche consenso: `npm run test:consent` controlla blocco preventivo, caricamento singolo dopo accettazione, revoca e pulizia dei cookie senza cancellare quelli tecnici.
