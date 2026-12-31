# Opzioni verificate per Sebastiano — 31 dicembre 2026

Ricognizione documentale, non benchmark della qualità dei modelli sull’italiano ironico. Nessun modello o servizio aggiuntivo installato e nessuna modifica al fornitore API attuale.

| Risorsa | Tipo | Possibile impiego | Vincoli |
| --- | --- | --- | --- |
| https://github.com/Pustur/whatsapp-chat-parser | Parser TypeScript, MIT | Lettura TXT nel browser o Node, confronto con il parser esistente | Non interpreta rapporti o intenzioni. Non sostituito automaticamente al parser già verificato. |
| https://github.com/openai/gpt-oss | Modelli a pesi aperti 20b/120b, Apache 2.0 e policy d’uso | Inferenza su infrastruttura propria o provider | Richiede calcolo, memoria e servizio di inferenza. I pesi non si caricano nel selettore modelli di ChatGPT e non sono serviti dalle API OpenAI. |
| https://github.com/QwenLM/Qwen3 | Famiglia di modelli a pesi aperti, Apache 2.0 secondo il repository | Alternativa per test con endpoint compatibile e infrastruttura dedicata | Verificare licenza della variante scelta e qualità: contesto lungo, JSON, citazioni, italiano, costi e latenza. Non un modello specializzato già validato per Sebastiano. |

Sites ospita l’interfaccia e il server applicativo; il suo Worker non è un server GPU per eseguire questi pesi. Un backend di inferenza esterno può essere chiamato via HTTP. Prima di sostituire l’API attuale servono prove su chat inventate e consenso per eventuali nuovi destinatari dei dati.

Un’integrazione con ChatGPT può esporre il servizio tramite un’app MCP/plugin, mantenendo il modello esterno. Questo è diverso dall’installare un LLM dentro ChatGPT. La documentazione attuale indica che i plugin con app ospitata su Sites sono creabili su qualsiasi piano, subordinatamente alle autorizzazioni; i collegamenti a server MCP personalizzati esterni seguono requisiti di piano e workspace propri.

Fonti ufficiali:
- https://help.openai.com/en/articles/11870455-openai-open-weight-models-gpt-oss
- https://help.openai.com/en/articles/20001256-plugins-in-chatgpt
- https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt

## Riferimenti editoriali della home

Consultate le home di What Brandon Thinks, What Are We e Rizr: promessa chiara, esempi illustrativi, casi d’uso, processo e FAQ. Testi, personaggio e illustrazioni di Sebastiano sono originali; nessun contatore clienti o testimonianza inventata. Chatdetective.com non è risultato consultabile attraverso lo strumento di ricerca: nessun contenuto gli viene attribuito.
