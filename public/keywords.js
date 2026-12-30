export function hasHaste(card,form='front'){
 return card?.family==='Sealed Unit'||(card?.[form]?.keywordIds||[]).some(id=>id==='haste'||card.keywords?.some(k=>k.id===id&&k.name?.toLowerCase()==='haste'));
}
