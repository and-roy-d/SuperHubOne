<#
  Rename weekly notes to <Monday YYYYMMDD>_Week<NN>.note (ISO week number).
  Example: 20251029_101037.note -> 20251027_Week44.note

  A second note in the same week gets _2, a third _3, and so on (by the old name's order).
  Notes already named YYYYMMDD_WeekNN... are left alone. Notes whose names do not start
  with a date are left alone.

  Default: dry run. It only prints what it would do.
    .\rename-weekly-notes.ps1
  Rename for real, and write rename-log.csv beside this script:
    .\rename-weekly-notes.ps1 -Apply
  Put the old names back, from rename-log.csv:
    .\rename-weekly-notes.ps1 -Undo
#>
param(
  [string]$Folder = 'F:\My Drive\Supernote\Note\Work\Weekly notes',
  [switch]$Apply,
  [switch]$Undo
)
$ErrorActionPreference = 'Stop'
$log = Join-Path $PSScriptRoot 'rename-log.csv'

if ($Undo) {
  if (-not (Test-Path $log)) { throw "No rename-log.csv beside this script." }
  foreach ($r in (Import-Csv $log)) {
    $from = Join-Path $Folder $r.New
    if (Test-Path -LiteralPath $from) {
      Rename-Item -LiteralPath $from -NewName $r.Old
      Write-Host "$($r.New) -> $($r.Old)"
    } else { Write-Warning "Not found: $($r.New)" }
  }
  return
}

function IsoWeek([datetime]$d) {
  # ISO 8601: the week that holds this date's Thursday
  $thu = $d.AddDays(3 - ((([int]$d.DayOfWeek) + 6) % 7))
  return [math]::Floor(($thu.DayOfYear - 1) / 7) + 1
}

$files = Get-ChildItem -LiteralPath $Folder -Filter *.note | Sort-Object Name
$taken = @{}
foreach ($f in $files) { $taken[$f.Name.ToLower()] = $true }
$plan = @()
$count = @{}
foreach ($f in $files) {
  if ($f.Name -match '^\d{8}_Week\d{2}') { continue }
  if ($f.Name -notmatch '^(\d{4})(\d{2})(\d{2})') { continue }
  $d = Get-Date -Year $Matches[1] -Month $Matches[2] -Day $Matches[3] -Hour 12 -Minute 0 -Second 0
  $mon = $d.AddDays(-((([int]$d.DayOfWeek) + 6) % 7))
  $base = '{0:yyyyMMdd}_Week{1:00}' -f $mon, (IsoWeek $mon)
  $count[$base] = 1 + [int]$count[$base]
  $new = if ($count[$base] -eq 1) { "$base.note" } else { "${base}_$($count[$base]).note" }
  while ($taken[$new.ToLower()]) { $count[$base]++; $new = "${base}_$($count[$base]).note" }
  $taken[$new.ToLower()] = $true
  $plan += [pscustomobject]@{Old = $f.Name; New = $new}
}

$plan | ForEach-Object { Write-Host "$($_.Old) -> $($_.New)" }
Write-Host ("{0} notes to rename." -f $plan.Count)
if (-not $Apply) { Write-Host 'Dry run: nothing changed. Run again with -Apply to rename.'; return }

$plan | Export-Csv -NoTypeInformation -Path $log
foreach ($p in $plan) { Rename-Item -LiteralPath (Join-Path $Folder $p.Old) -NewName $p.New }
Write-Host "Renamed. The old names are in $log (use -Undo to put them back)."
