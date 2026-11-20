# Runner script for Google Play Store translations
param(
    [ValidateSet("list", "list-all", "validate", "dry-run", "export", "auto")]
    [string]$Mode = "list"
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeScript = Join-Path $scriptDir "deploy_store_translations.cjs"
$builderScript = Join-Path $scriptDir "build_store_translations.cjs"

Write-Output "Running Google Play Store Translations Runner in mode: $Mode"

if ($Mode -eq "list") {
    node $nodeScript --list
} elseif ($Mode -eq "list-all") {
    node $nodeScript --list-all
} elseif ($Mode -eq "validate") {
    node $nodeScript --validate
} elseif ($Mode -eq "export") {
    node $builderScript
} elseif ($Mode -eq "dry-run") {
    node $nodeScript --dry-run
} else {
    node $nodeScript
}
