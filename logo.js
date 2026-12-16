// Original geometric lettering. Shared outlines also form the extruded edges.
(() => {
  const glyph = {
    P: [73,'M0 0H58L73 14V56L59 70H27V100H0ZM27 22V48H43L47 44V26L43 22Z'],
    O: [78,'M15 0H63L78 15V85L63 100H15L0 85V15ZM31 22L27 26V74L31 78H47L51 74V26L47 22Z'],
    W: [102,'M0 0H26L31 55L42 12H61L72 55L77 0H103L89 100H62L51 61L40 100H13Z'],
    D: [77,'M0 0H56L77 19V81L56 100H0ZM27 23V77H43L50 70V30L43 23Z'],
    E: [64,'M0 0H64V23H27V38H58V60H27V77H64V100H0Z'],
    R: [78,'M0 0H59L73 14V51L60 63L79 100H49L34 68H27V100H0ZM27 22V46H43L47 42V26L43 22Z'],
    B: [76,'M0 0H59L73 13V39L64 48L76 58V86L62 100H0ZM27 21V39H42L46 35V25L42 21ZM27 60V79H45L49 75V64L45 60Z'],
    U: [78,'M0 0H27V73L32 78H46L51 73V0H78V84L62 100H16L0 84Z'],
    N: [79,'M0 0H25L54 51V0H79V100H54L25 49V100H0Z']
  };
  const word = (text, scale, top, id) => {
    let pen = 0;
    const letters = [...text].map(letter => {
      const [width,d] = glyph[letter];
      const path = '<path transform="translate('+pen+')" d="'+d+'"/>';
      pen += width + 7;
      return path;
    }).join('');
    const start = 305 - (pen-7)*scale/2 + (140-top)*.17;
    return '<g id="'+id+'" transform="translate('+start+' '+top+') skewX(-10) scale('+scale+' 1)">'+letters+'</g>';
  };
  const face = (id, grad, edge) =>
    '<use href="#'+id+'" stroke="#0b3058" stroke-width="19" fill="#0b3058" transform="translate(-2 9)"/>'+
    '<use href="#'+id+'" stroke="#0b3058" stroke-width="14" fill="#0b3058"/>'+
    '<use href="#'+id+'" fill="'+edge+'" transform="translate(-1 6)"/>'+
    '<use href="#'+id+'" fill="url(#'+grad+')"/>';
  document.querySelector('#logo').innerHTML =
    '<defs><linearGradient id="ice" x2="0" y2="1"><stop offset=".55" stop-color="white"/><stop offset=".56" stop-color="#e0f7ff"/><stop offset="1" stop-color="#b0eaff"/></linearGradient>'+
    '<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff58a"/><stop offset=".52" stop-color="#ffdf35"/><stop offset=".53" stop-color="#ffc222"/><stop offset="1" stop-color="#ff9a18"/></linearGradient>'+
    word('POWDER',1.04,26,'powder')+word('BOUND',1.085,134,'bound')+'</defs>'+
    '<g fill-rule="evenodd" stroke-linejoin="round" transform="rotate(-4 305 137)">'+
    '<path d="M12 163H112L106 185H48ZM14 195H98L95 209H50ZM493 155H594L561 175H490ZM500 188H570L533 202H486Z" fill="white"/>'+
    face('powder','ice','#57b5e5')+face('bound','gold','#ed681d')+
    '<g fill="white"><path d="M65 37 Q67 21 87 22 Q95 10 116 17 Q124 20 130 27 L119 36 Q99 28 92 42 L83 42 Q79 32 65 37Z"/>'+
    '<path d="m545 4 4 15 14 4-14 4-4 16-4-16-14-4 14-4Zm-410 207 4 17 16 4-16 4-4 16-5-16-15-4 15-4ZM497 114l3 11 11 3-11 3-3 12-3-12-11-3 11-3Z"/></g></g>';
})();
