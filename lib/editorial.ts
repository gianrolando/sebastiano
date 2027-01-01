/** House typography applies to presentation; original source messages stay intact. */
export const editorialPunctuation=(text:string)=>text.replace(/\.(»|”)(\.)?/g,'$1.');
export const quoteText=(text:string)=>editorialPunctuation('«'+text+'»');
