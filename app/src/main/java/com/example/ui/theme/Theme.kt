package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val LukuluDarkColorScheme = darkColorScheme(
    primary = NeonLime,
    onPrimary = Color(0xFF080808),
    primaryContainer = HeroOliveSurface,
    onPrimaryContainer = NeonLime,
    secondary = LabelGold,
    onSecondary = Color(0xFF0A0A0A),
    secondaryContainer = CardSurfaceHigh,
    onSecondaryContainer = LabelGold,
    tertiary = CrmAmber,
    onTertiary = Color(0xFF0A0A0A),
    background = ObsidianBg,
    onBackground = InkPrimary,
    surface = GlassSurface,
    onSurface = InkPrimary,
    surfaceVariant = CardSurfaceHigh,
    onSurfaceVariant = InkMuted,
    outline = BorderLine,
    outlineVariant = BorderStrong,
    error = DangerCoral,
    onError = Color(0xFF0A0A0A)
)

private val LukuluShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(24.dp)
)

@Composable
fun LukuluHQTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LukuluDarkColorScheme,
        typography = LukuluTypography,
        shapes = LukuluShapes,
        content = content
    )
}
