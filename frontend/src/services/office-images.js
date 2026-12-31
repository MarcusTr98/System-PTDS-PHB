const ns = 'http://schemas.openxmlformats.org/';
const main = ns + 'drawingml/2006/main';
const rel = ns + 'officeDocument/2006/relationships';
const extent = 'cx="5400000" cy="3600000"';
export function media(images, root) {
  return Object.fromEntries(
    images.map(({ src }, i) => [
      root + '/media/figure' + i + '.jpg',
      Uint8Array.from(atob(src.split(',')[1]), (v) => v.charCodeAt(0)),
    ])
  );
}
function picture(prefix, i, rid) {
  return `<${prefix}:pic><${prefix}:nvPicPr><${prefix}:cNvPr id="${i + 1}" name="figure${i}"/><${prefix}:cNvPicPr/></${prefix}:nvPicPr><${prefix}:blipFill><a:blip r:embed="rId${rid}"/><a:stretch><a:fillRect/></a:stretch></${prefix}:blipFill><${prefix}:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${extent}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></${prefix}:spPr></${prefix}:pic>`;
}
export function wordImage(i) {
  return `<w:p><w:r><w:drawing><wp:inline xmlns:wp="${ns}drawingml/2006/wordprocessingDrawing" xmlns:a="${main}" xmlns:r="${rel}" xmlns:pic="${ns}drawingml/2006/picture"><wp:extent ${extent}/><wp:docPr id="${i + 1}" name="figure${i}"/><a:graphic><a:graphicData uri="${ns}drawingml/2006/picture">${picture('pic', i, i + 2)}</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
export function excelImages(images) {
  return `<xdr:wsDr xmlns:xdr="${ns}drawingml/2006/spreadsheetDrawing" xmlns:a="${main}" xmlns:r="${rel}">${images.map((_, i) => `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${2 + i * 23}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext ${extent}/>${picture('xdr', i, i + 1)}<xdr:clientData/></xdr:oneCellAnchor>`).join('')}</xdr:wsDr>`;
}
