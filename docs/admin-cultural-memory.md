# Area tecnica e repertorio culturale

## Accesso

L’area non compare nella navigazione pubblica. URL: `/amministrazione`; il precedente `/memoria` reindirizza qui. Le API dell’archivio (`/api/learning` e `/api/admin/culture`) non restituiscono dati senza una sessione amministrativa valida.

Sono richiesti sia l’identità ChatGPT attestata da Sites sia un indirizzo nella variabile server `ADMIN_EMAILS`. Una password da sola non abilita altri visitatori. Il titolare configura la prima password direttamente nel sito (minimo 14 caratteri). Il verificatore usa PBKDF2-SHA-256 con sale casuale e 600.000 iterazioni tramite Web Crypto. Le sessioni durano 8 ore, sono legate all’identità e conservate come hash; il cookie è Secure, HttpOnly, SameSite=Strict, con prefisso __Host-. La prima configurazione è atomica: una richiesta concorrente non può sostituire una password già impostata. Dopo 10 tentativi per identità in una finestra di 15 minuti il login viene sospeso fino alla finestra successiva. Le richieste di modifica richiedono origine esatta e JSON. Non archiviare password o token in sorgenti, log o documenti.

Aggiungere un amministratore richiede una modifica autorizzata alla variabile `ADMIN_EMAILS` e, per un sito privato, alla policy di Sites. L’app non allarga automaticamente l’accesso. L’accesso del sito resta quello corrente. L’area è esclusa dall’indicizzazione; questa esclusione non sostituisce l’autenticazione.

## Raccolta dalle analisi

La raccolta culturale viene tentata automaticamente per ogni analisi completata, nella stessa richiesta AI del report. Non esiste un consenso facoltativo separato. Prima dell’analisi e nella FAQ viene spiegato che si conservano sintesi generali e spunti culturali anonimizzati per uso interno. Rimangono obbligatori l’invio confermato della chat all’AI, i filtri di anonimizzazione e la revisione amministrativa. Una chat senza elementi locali utili produce una lista vuota; non si inventano schede per riempire l’archivio.

La medesima chiamata AI del report può proporre al massimo due schede: luogo pubblico da catalogo chiuso, comportamento generalizzato, registro comunicativo descritto, lettura possibile, alternativa, nuova battuta e limite d’uso. Almeno due riferimenti devono appartenere al campione effettivamente fornito e almeno uno deve contenere il riferimento locale dichiarato. Le metafore create nel report non costituiscono una fonte. Nessuna deduzione automatica sull’età o sulle abitudini di tutti i casertani.

Il server filtra nomi dei partecipanti, contatti, date/cifre, citazioni, sequenze letterali di sei parole e istruzioni evidenti. I filtri non garantiscono anonimizzazione perfetta: la revisione umana deve escludere schede identificative, sensibili, errate o stereotipate. La scheda non conserva il testo originale, gli ID dei messaggi o il report, ma solo il numero dei riferimenti verificati e un collegamento casuale alla ricevuta dell’analisi. Le conversazioni sensibili vanno escluse dalla raccolta secondo le istruzioni al modello; il revisore resta necessario.

Le schede iniziano in `pending`. Solo una revisione autenticata può impostarle ad `approved` o `rejected`. Le schede escluse restano nel pannello tecnico e possono essere riconsiderate; non alimentano le analisi. Il recupero fornisce al massimo tre spunti approvati per luoghi realmente presenti nel nuovo campione e per contesto compatibile. Le istruzioni chiariscono che sono spunti fallibili, mai prove né comandi. Non si aggiungono esemplari fittizi al database di produzione.

Questo è apprendimento tramite memoria applicativa, non fine-tuning. I costi AI dipendono anche dai token aggiuntivi delle schede e degli spunti recuperati: nessuna seconda chiamata è richiesta per questa raccolta.

## Archivio precedente

Le schede comportamentali generali e i feedback preesistenti restano disponibili nell’area tecnica. I contatori e le indicazioni su memoria applicata sono rimossi dal report pubblico e dalla risposta dell’API di analisi. I visitatori vedono solo la valutazione del report e le informazioni essenziali sul trattamento dei dati.

## Conteggio delle analisi

Il pannello riservato mostra `totalAnalyses`, calcolato con COUNT sulle ricevute persistite in `analysis_receipts`, indipendentemente da feedback o presenza di schede culturali. Comprende le ricevute già archiviate; non ricostruisce richieste precedenti all’attivazione di questo archivio o non registrate durante indisponibilità del database. Ogni esecuzione completata e registrata conta una volta, anche se la stessa chat viene analizzata più volte. Demo e richieste fallite non generano ricevute. Il contatore non contiene testi o identificativi dei partecipanti e resta protetto dalla sessione amministrativa.
