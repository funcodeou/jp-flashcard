param(
    [Parameter(Mandatory = $true)]
    [string]$InputJson,

    [Parameter(Mandatory = $true)]
    [string]$OutputXlsx,

    [string]$SheetName = '工作表1'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$rawJson = [System.IO.File]::ReadAllText($InputJson, [System.Text.Encoding]::UTF8)
$rows = $rawJson | ConvertFrom-Json

$headers = @('単語', '分類', '例文', '例文(アクセント)', '単語(アクセント)', '出處')
$colLetters = @('A', 'B', 'C', 'D', 'E', 'F')

function Escape-XmlText([string]$text) {
    if ($null -eq $text) { return '' }
    return [System.Security.SecurityElement]::Escape($text)
}

$sb = New-Object System.Text.StringBuilder
[void]$sb.Append('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>')
[void]$sb.Append('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">')
[void]$sb.Append('<sheetData>')

[void]$sb.Append('<row r="1">')
for ($c = 0; $c -lt 6; $c++) {
    $ref = "$($colLetters[$c])1"
    $val = Escape-XmlText $headers[$c]
    [void]$sb.Append("<c r=`"$ref`" t=`"inlineStr`"><is><t>$val</t></is></c>")
}
[void]$sb.Append('</row>')

$rowIdx = 2
foreach ($item in $rows) {
    [void]$sb.Append("<row r=`"$rowIdx`">")
    $vals = @($item.A, $item.B, $item.C, $item.D, $item.E, $item.F)
    for ($c = 0; $c -lt 6; $c++) {
        $ref = "$($colLetters[$c])$rowIdx"
        $val = Escape-XmlText ([string]$vals[$c])
        [void]$sb.Append("<c r=`"$ref`" t=`"inlineStr`"><is><t xml:space=`"preserve`">$val</t></is></c>")
    }
    [void]$sb.Append('</row>')
    $rowIdx++
}

[void]$sb.Append('</sheetData>')
[void]$sb.Append('</worksheet>')
$sheetXml = $sb.ToString()

$escapedSheetName = Escape-XmlText $SheetName

$contentTypesXml = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>
'@

$relsXml = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>
'@

$workbookXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="$escapedSheetName" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>
"@

$workbookRelsXml = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>
'@

$stylesXml = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>
</styleSheet>
'@

$outDir = Split-Path -Parent $OutputXlsx
if ($outDir -and -not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}
if (Test-Path $OutputXlsx) {
    Remove-Item -Path $OutputXlsx -Force
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$fs = [System.IO.File]::Open($OutputXlsx, [System.IO.FileMode]::Create, [System.IO.FileAccess]::ReadWrite)
try {
    $zip = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create, $false)
    try {
        $entries = @{
            '[Content_Types].xml'        = $contentTypesXml
            '_rels/.rels'                = $relsXml
            'xl/workbook.xml'            = $workbookXml
            'xl/_rels/workbook.xml.rels' = $workbookRelsXml
            'xl/styles.xml'              = $stylesXml
            'xl/worksheets/sheet1.xml'   = $sheetXml
        }
        foreach ($kv in $entries.GetEnumerator()) {
            $entry = $zip.CreateEntry($kv.Key, [System.IO.Compression.CompressionLevel]::Optimal)
            $sw = New-Object System.IO.StreamWriter($entry.Open(), $utf8NoBom)
            try {
                $sw.Write($kv.Value)
            } finally {
                $sw.Dispose()
            }
        }
    } finally {
        $zip.Dispose()
    }
} finally {
    $fs.Dispose()
}

Write-Output "Exported $($rows.Count) data rows to $OutputXlsx"
