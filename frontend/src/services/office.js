import { media, wordImage, excelImages } from './office-images.js';
import { zipSync, strToU8 } from 'fflate';
import { headers } from './contest-report.js';
const ns = 'http://schemas.openxmlformats.org/';
const rel = ns + 'officeDocument/2006/relationships';
const mime = 'application/vnd.openxmlformats-officedocument.';
const escape = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function links(items) {
  return (
    '<Relationships xmlns="' +
    ns +
    'package/2006/relationships">' +
    items
      .map(
        ([type, target], i) =>
          '<Relationship Id="rId' +
          (i + 1) +
          '" Type="' +
          rel +
          '/' +
          type +
          '" Target="' +
          target +
          '"/>'
      )
      .join('') +
    '</Relationships>'
  );
}
function pack(main, files, types) {
  files['_rels/.rels'] = links([['officeDocument', main]]);
  files['[Content_Types].xml'] =
    '<Types xmlns="' +
    ns +
    'package/2006/content-types"><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    Object.entries(types)
      .map(
        ([file, type]) => '<Override PartName="/' + file + '" ContentType="' + mime + type + '+xml"/>'
      )
      .join('') +
    '</Types>';
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([path, xml]) => [path, typeof xml === 'string' ? strToU8(xml) : xml])
    )
  );
}
export function word({ intro, blocks, author, appendix = [], images = [] }) {
  const para = (text, bold = false, align = 'both', style = '', size = 26) =>
    '<w:p><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/><w:jc w:val="' +
    align +
    '"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>' +
    (bold ? '<w:b/>' : '') +
    style +
    '<w:sz w:val="' +
    size +
    '"/></w:rPr><w:t xml:space="preserve">' +
    escape(text).replaceAll('\n', '</w:t><w:br/><w:t xml:space="preserve">') +
    '</w:t></w:r></w:p>';
  const renderBlock = ({ title, text, widths, headers, rows }) => {
    if (title) return para(title, true, 'left', '', 28).replace('<w:pPr>', '<w:pPr><w:keepNext/>');
    if (!headers) return para(text);
    const grid = widths.map((w) => '<w:gridCol w:w="' + w + '"/>').join('');
    const content = [headers, ...rows]
      .map((row, i) => {
        const bold = i === 0 || i === rows.length;
        const fill = bold ? 'DCE8EF' : i % 2 ? 'F8FAFB' : 'ECF2F5';
        const cells = row
          .map(
            (v, j) =>
              '<w:tc><w:tcPr><w:tcW w:type="dxa" w:w="' +
              widths[j] +
              '"/><w:shd w:fill="' +
              fill +
              '"/></w:tcPr>' +
              para(v ?? '—', bold, widths[j] < 2000 ? 'right' : 'left', '', 23) +
              '</w:tc>'
          )
          .join('');
        return (
          '<w:tr><w:trPr><w:cantSplit/>' + (i ? '' : '<w:tblHeader/>') + '</w:trPr>' + cells + '</w:tr>'
        );
      })
      .join('');
    return '<w:tbl><w:tblGrid>' + grid + '</w:tblGrid>' + content + '</w:tbl>';
  };
  const headingCell = (width, values) =>
    '<w:tc><w:tcPr><w:tcW w:type="dxa" w:w="' + width + '"/></w:tcPr>' + values.join('') + '</w:tc>';
  const body =
    '<w:tbl><w:tblGrid><w:gridCol w:w="3600"/><w:gridCol w:w="5470"/></w:tblGrid><w:tr>' +
    headingCell(3600, [
      para(intro[0].split('\n')[0], false, 'center', '', 24),
      para(intro[0].split('\n')[1], true, 'center', '<w:u w:val="single"/>', 24),
      para(intro[3], false, 'center'),
    ]) +
    headingCell(5470, [
      para(intro[1], true, 'center', '', 24),
      para(intro[2], true, 'center', '<w:u w:val="single"/>'),
      para(intro[4], false, 'center', '<w:i/>'),
    ]) +
    '</w:tr></w:tbl>' +
    intro
      .slice(5)
      .map((x, i) => para(x, i < 2, 'center', '', i === 0 ? 28 : 26))
      .join('') +
    blocks.map(renderBlock).join('') +
    '<w:tbl><w:tblGrid><w:gridCol w:w="4535"/><w:gridCol w:w="4535"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' +
    headingCell(4535, [
      para('NGƯỜI LẬP BÁO CÁO', true, 'center', '', 24),
      para('\n\n' + (author || '…'), false, 'center'),
    ]) +
    headingCell(4535, [para('TM. BAN CHỈ HUY\nTRƯỞNG BAN', true, 'center', '', 24)]) +
    '</w:tr></w:tbl>' +
    para('Nơi nhận: Như trên, lưu VT.', false, 'left', '<w:i/>', 22);
  return pack(
    'word/document.xml',
    {
      ...media(images, 'word'),
      'word/_rels/document.xml.rels': links([
        ['header', 'header1.xml'],
        ...images.map((_, i) => ['image', 'media/figure' + i + '.jpg']),
      ]),
      'word/header1.xml':
        '<w:hdr xmlns:w="' +
        ns +
        'wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:fldSimple w:instr="PAGE"><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/><w:sz w:val="26"/></w:rPr><w:t>2</w:t></w:r></w:fldSimple></w:p></w:hdr>',
      'word/document.xml':
        '<w:document xmlns:w="' +
        ns +
        'wordprocessingml/2006/main"><w:body>' +
        body +
        appendix.map((text) => para(text, text.startsWith('Phụ lục ·'), 'left', '', 22)).join('') +
        images.map((img, i) => wordImage(i) + para(img.label, false, 'center')).join('') +
        '<w:sectPr xmlns:r="' +
        rel +
        '"><w:headerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:bottom="1134" w:left="1701" w:right="1134" w:header="500" w:footer="500" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>',
    },
    {
      'word/header1.xml': 'wordprocessingml.header',
      'word/document.xml': 'wordprocessingml.document.main',
    }
  );
}
const sheetNS = ns + 'spreadsheetml/2006/main';
const col = (i) => String.fromCharCode(65 + i);
function worksheet(rows, chart) {
  const body = rows
    .map(
      (r, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        r
          .map(
            (v, j) =>
              '<c r="' +
              col(j) +
              (i + 1) +
              '" s="' +
              (i === 0 ? 1 : 0) +
              '" ' +
              (typeof v === 'number'
                ? 't="n"><v>' + v + '</v>'
                : 't="inlineStr"><is><t xml:space="preserve">' + escape(v) + '</t></is>') +
              '</c>'
          )
          .join('') +
        '</row>'
    )
    .join('');
  return (
    '<worksheet xmlns="' +
    sheetNS +
    '" xmlns:r="' +
    rel +
    '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>' +
    rows[0]
      .map(
        (_, i) =>
          '<col min="' +
          (i + 1) +
          '" max="' +
          (i + 1) +
          '" width="' +
          (i === 0 ? 32 : i === 3 ? 38 : 23) +
          '" customWidth="1"/>'
      )
      .join('') +
    '</cols><sheetData>' +
    body +
    '</sheetData>' +
    (chart ? '<drawing r:id="rId1"/>' : '') +
    '</worksheet>'
  );
}
function graph(name, rows, indices) {
  const ref = (i, type) => {
    const range = "'" + name + "'!$" + col(i) + '$2:$' + col(i) + '$' + rows.length;
    return (
      '<c:' +
      type +
      'Ref><c:f>' +
      range +
      '</c:f><c:' +
      type +
      'Cache><c:ptCount val="' +
      (rows.length - 1) +
      '"/>' +
      rows
        .slice(1)
        .map((r, k) =>
          r[i] === '' ? '' : '<c:pt idx="' + k + '"><c:v>' + escape(r[i]) + '</c:v></c:pt>'
        )
        .join('') +
      '</c:' +
      type +
      'Cache></c:' +
      type +
      'Ref>'
    );
  };
  const series = indices
    .map(
      (i, k) =>
        '<c:ser><c:idx val="' +
        k +
        '"/><c:order val="' +
        k +
        '"/><c:tx><c:v>' +
        rows[0][i] +
        '</c:v></c:tx><c:cat>' +
        ref(0, 'str') +
        '</c:cat><c:val>' +
        ref(i, 'num') +
        '</c:val></c:ser>'
    )
    .join('');
  return (
    '<c:chartSpace xmlns:c="' +
    ns +
    'drawingml/2006/chart"><c:chart><c:plotArea><c:layout/><c:barChart><c:barDir val="bar"/><c:grouping val="clustered"/>' +
    series +
    '<c:axId val="1"/><c:axId val="2"/></c:barChart><c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="l"/><c:crossAx val="2"/></c:catAx><c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="b"/><c:crossAx val="1"/></c:valAx></c:plotArea><c:legend><c:legendPos val="b"/></c:legend></c:chart></c:chartSpace>'
  );
}
export function excel({ sheets, rows, images = [] }) {
  const files = {},
    types = { 'xl/workbook.xml': 'spreadsheetml.sheet.main', 'xl/styles.xml': 'spreadsheetml.styles' };
  files['xl/styles.xml'] =
    '<styleSheet xmlns="' +
    sheetNS +
    '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF12655F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const names = Object.keys(sheets);
  files['xl/workbook.xml'] =
    '<workbook xmlns="' +
    sheetNS +
    '" xmlns:r="' +
    rel +
    '"><sheets>' +
    names
      .map((n, i) => '<sheet name="' + n + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>')
      .join('') +
    '</sheets></workbook>';
  files['xl/_rels/workbook.xml.rels'] = links([
    ...names.map((_, i) => ['worksheet', 'worksheets/sheet' + (i + 1) + '.xml']),
    ['styles', 'styles.xml'],
  ]);
  names.forEach((name, i) => {
    const path = 'worksheets/sheet' + (i + 1) + '.xml',
      data = sheets[name];
    const graphs =
      i === 0
        ? [
            [2, 3],
            [4, 5],
          ]
        : ['Điểm sơ tán', 'Sự cố'].includes(name) && data.length > 1
          ? name === 'Sự cố'
            ? [[1]]
            : [[2, 3], [6]]
          : [];
    files['xl/' + path] = worksheet(data, graphs.length);
    types['xl/' + path] = 'spreadsheetml.worksheet';
    if (name === 'Hình ảnh' && images.length) {
      const captions = [['Phụ lục bản đồ và ảnh']];
      images.forEach((img, j) => {
        while (captions.length < 1 + j * 23) captions.push([]);
        captions.push([img.label]);
      });
      files['xl/' + path] = worksheet(captions, true);
      Object.assign(files, media(images, 'xl'));
      files['xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels'] = links([
        ['drawing', '../drawings/photos.xml'],
      ]);
      files['xl/drawings/photos.xml'] = excelImages(images);
      files['xl/drawings/_rels/photos.xml.rels'] = links(
        images.map((_, j) => ['image', '../media/figure' + j + '.jpg'])
      );
      types['xl/drawings/photos.xml'] = 'drawing';
      return;
    }
    if (!graphs.length) return;
    const drawing = 'drawing' + i + '.xml',
      series = i === 0 ? [headers, ...rows] : data;
    files['xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels'] = links([
      ['drawing', '../drawings/' + drawing],
    ]);
    files['xl/drawings/_rels/' + drawing + '.rels'] = links(
      graphs.map((_, j) => ['chart', '../charts/chart' + i + j + '.xml'])
    );
    types['xl/drawings/' + drawing] = 'drawing';
    files['xl/drawings/' + drawing] =
      '<xdr:wsDr xmlns:xdr="' +
      ns +
      'drawingml/2006/spreadsheetDrawing" xmlns:a="' +
      ns +
      'drawingml/2006/main" xmlns:r="' +
      rel +
      '">' +
      graphs
        .map((indices, j) => {
          const chart = 'xl/charts/chart' + i + j + '.xml';
          files[chart] = graph(name, series, indices);
          types[chart] = 'drawingml.chart';
          const h = Math.max(18, series.length * 2);
          return (
            '<xdr:oneCellAnchor><xdr:from><xdr:col>8</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' +
            j * (h + 2) +
            '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="6400000" cy="' +
            h * 190500 +
            '"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' +
            (j + 1) +
            '" name="Biểu đồ ' +
            (j + 1) +
            '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' +
            ns +
            'drawingml/2006/chart"><c:chart xmlns:c="' +
            ns +
            'drawingml/2006/chart" r:id="rId' +
            (j + 1) +
            '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>'
          );
        })
        .join('') +
      '</xdr:wsDr>';
  });
  return pack('xl/workbook.xml', files, types);
}
