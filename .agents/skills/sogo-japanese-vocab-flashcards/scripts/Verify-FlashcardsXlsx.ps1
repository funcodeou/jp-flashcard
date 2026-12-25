param(
    [Parameter(Mandatory = $true)]
    [string]$XlsxPath,

    [string]$OriginalJson = '',

    [switch]$SkipPosCheck
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Read-InlineXlsx([string]$path) {
    $fs = [System.IO.File]::Open($path, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    try {
        $zip = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Read)
        try {
            $entry = $zip.GetEntry('xl/worksheets/sheet1.xml')
            if ($null -eq $entry) { throw "Missing xl/worksheets/sheet1.xml in $path" }
            $sr = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
            $xmlText = $sr.ReadToEnd()
            $sr.Dispose()
            [xml]$doc = $xmlText
            $ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
            $ns.AddNamespace('m', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main')
            $result = New-Object System.Collections.Generic.List[object]
            foreach ($rowNode in $doc.SelectNodes('//m:sheetData/m:row', $ns)) {
                $cells = @{}
                foreach ($cNode in $rowNode.SelectNodes('m:c', $ns)) {
                    $ref = $cNode.GetAttribute('r')
                    $col = ($ref -replace '[0-9]', '')
                    $tNode = $cNode.SelectSingleNode('m:is/m:t', $ns)
                    $cells[$col] = if ($null -ne $tNode) { $tNode.InnerText } else { '' }
                }
                $result.Add([PSCustomObject]@{
                    row = [int]$rowNode.GetAttribute('r')
                    A   = $cells['A']
                    B   = $cells['B']
                    C   = $cells['C']
                    D   = $cells['D']
                    E   = $cells['E']
                    F   = $cells['F']
                })
            }
            return $result
        } finally {
            $zip.Dispose()
        }
    } finally {
        $fs.Dispose()
    }
}

$errors = New-Object System.Collections.Generic.List[string]
$rows = Read-InlineXlsx $XlsxPath

$expectedHeader = @('単語', '分類', '例文', '例文(アクセント)', '単語(アクセント)', '出處')
$actualHeader = @($rows[0].A, $rows[0].B, $rows[0].C, $rows[0].D, $rows[0].E, $rows[0].F)
if (($expectedHeader -join '|') -ne ($actualHeader -join '|')) {
    $errors.Add("Header mismatch: $($actualHeader -join ', ')")
}

for ($i = 1; $i -lt $rows.Count; $i++) {
    $r = $rows[$i]
    foreach ($col in @('A', 'B', 'C', 'D', 'E', 'F')) {
        if ([string]::IsNullOrWhiteSpace($r.$col)) {
            $errors.Add("Row $($r.row) col $col is empty")
        }
    }
    if ($r.C -notmatch '\[[^\]]+\]') {
        $errors.Add("Row $($r.row) missing [] in C")
    }
    if ($r.C -notmatch '\([^\)]+\)') {
        $errors.Add("Row $($r.row) missing () in C")
    }
    if (-not $SkipPosCheck) {
        if ($r.B -match '^動詞' -and $r.E -notmatch '^<(自|他)[123]>\[') {
            $errors.Add("Row $($r.row) verb missing POS tag in E: $($r.E)")
        }
        if ($r.B -match '^形容詞' -and $r.E -notmatch '^<(い形|な形)>\[') {
            $errors.Add("Row $($r.row) adj missing POS tag in E: $($r.E)")
        }
    }
}

if (-not [string]::IsNullOrWhiteSpace($OriginalJson)) {
    $origRaw = [System.IO.File]::ReadAllText($OriginalJson, [System.Text.Encoding]::UTF8)
    $origRows = $origRaw | ConvertFrom-Json
    if ($rows.Count -ne $origRows.Count) {
        $errors.Add("Row count mismatch vs original: $($rows.Count) vs $($origRows.Count)")
    } else {
        for ($i = 1; $i -lt $rows.Count; $i++) {
            $w = $rows[$i]
            $o = $origRows[$i]
            foreach ($col in @('A', 'B', 'D', 'E', 'F')) {
                if ($w.$col -ne $o.$col) {
                    $errors.Add("Row $($w.row) col $col modified vs original")
                }
            }
            $origJp = ($o.C -split '。', 2)[0]
            $newJp  = ($w.C -split '。', 2)[0]
            if ($origJp -ne $newJp) {
                $errors.Add("Row $($w.row) Japanese text modified")
            }
        }
    }
}

if ($errors.Count -eq 0) {
    Write-Output "VALIDATION_PASSED: 0 errors across $($rows.Count - 1) data rows in $XlsxPath"
} else {
    Write-Output "VALIDATION_FAILED: $($errors.Count) errors (showing first 30):"
    $errors | Select-Object -First 30 | ForEach-Object { Write-Output "  - $_" }
    exit 1
}
