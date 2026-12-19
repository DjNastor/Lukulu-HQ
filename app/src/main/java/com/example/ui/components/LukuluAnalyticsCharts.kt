package com.example.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.GlassSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.math.sin

data class AreaSeriesPoint(
    val label: String,
    val primaryValue: Float,
    val secondaryValue: Float = 0f,
    val tooltipTitle: String,
    val primaryFormatted: String,
    val secondaryFormatted: String = ""
)

data class GroupedBarItem(
    val label: String,
    val primaryValue: Float,
    val secondaryValue: Float,
    val tooltipTitle: String,
    val primaryFormatted: String,
    val secondaryFormatted: String
)

data class DonutSegmentItem(
    val label: String,
    val value: Int,
    val sharePct: Int,
    val color: Color
)

@Composable
fun LukuluAreaTrendChart(
    points: List<AreaSeriesPoint>,
    primarySeriesLabel: String,
    secondarySeriesLabel: String,
    primaryColor: Color = NeonLime,
    secondaryColor: Color = LabelGold,
    yAxisFormatter: (Float) -> String,
    showSecondarySeries: Boolean = true,
    emptyMessage: String = "No trend records yet for this timeframe.",
    modifier: Modifier = Modifier
) {
    if (points.isEmpty()) {
        ChartEmptyPlaceholder(message = emptyMessage, modifier = modifier)
        return
    }

    var selectedIdx by remember(points) { mutableIntStateOf((points.size - 1).coerceAtLeast(0)) }
    var animTarget by remember { mutableStateOf(0f) }
    LaunchedEffect(points) { animTarget = 1f }
    val progress by animateFloatAsState(
        targetValue = animTarget,
        animationSpec = tween(durationMillis = 280),
        label = "area_chart_reveal"
    )

    val maxPrimary = remember(points) {
        (points.maxOfOrNull { it.primaryValue } ?: 1f).coerceAtLeast(1f) * 1.15f
    }
    val maxSecondary = remember(points) {
        (points.maxOfOrNull { it.secondaryValue } ?: 100f).coerceAtLeast(1f)
    }

    val safeIndex = selectedIdx.coerceIn(0, points.lastIndex)
    val activePoint = points[safeIndex]

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        // Recharts-style interactive tooltip card synced to tapped/active point
        Surface(
            color = CardSurfaceHigh,
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, primaryColor.copy(alpha = 0.4f)),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("area_chart_tooltip_card")
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = activePoint.tooltipTitle,
                        style = MaterialTheme.typography.labelSmall,
                        color = InkMuted
                    )
                    Text(
                        text = "$primarySeriesLabel: ${activePoint.primaryFormatted}",
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                        color = primaryColor
                    )
                }
                if (showSecondarySeries && activePoint.secondaryFormatted.isNotBlank()) {
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = secondarySeriesLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted
                        )
                        Text(
                            text = activePoint.secondaryFormatted,
                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
                            color = secondaryColor
                        )
                    }
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Left Y-axis ticks
            Column(
                modifier = Modifier
                    .height(180.dp)
                    .padding(end = 8.dp),
                verticalArrangement = Arrangement.SpaceBetween,
                horizontalAlignment = Alignment.End
            ) {
                listOf(1f, 0.5f, 0f).forEach { ratio ->
                    Text(
                        text = yAxisFormatter(maxPrimary * ratio),
                        style = MaterialTheme.typography.labelSmall,
                        color = InkMuted,
                        maxLines = 1
                    )
                }
            }

            // CartesianGrid + Area + Line + Active Cursor
            Canvas(
                modifier = Modifier
                    .weight(1f)
                    .height(180.dp)
                    .pointerInput(points) {
                        detectTapGestures { offset ->
                            if (points.size == 1) {
                                selectedIdx = 0
                            } else {
                                val padX = 12.dp.toPx()
                                val usableW = (size.width - padX * 2).coerceAtLeast(1f)
                                val ratio = ((offset.x - padX) / usableW).coerceIn(0f, 1f)
                                selectedIdx = (ratio * (points.size - 1)).roundToInt()
                                    .coerceIn(0, points.lastIndex)
                            }
                        }
                    }
            ) {
                val padX = 10.dp.toPx()
                val padTop = 10.dp.toPx()
                val padBottom = 10.dp.toPx()
                val chartW = (size.width - padX * 2).coerceAtLeast(1f)
                val chartH = (size.height - padTop - padBottom).coerceAtLeast(1f)

                val dashEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 10f), 0f)
                listOf(0f, 0.25f, 0.5f, 0.75f, 1f).forEach { step ->
                    val y = padTop + chartH * step
                    drawLine(
                        color = BorderLine,
                        start = Offset(padX, y),
                        end = Offset(padX + chartW, y),
                        strokeWidth = 1.dp.toPx(),
                        pathEffect = dashEffect
                    )
                }

                fun xFor(i: Int): Float = if (points.size <= 1) {
                    padX + chartW / 2f
                } else {
                    padX + (i.toFloat() / (points.size - 1)) * chartW
                }

                fun yPrimary(v: Float): Float {
                    val norm = ((v / maxPrimary) * progress).coerceIn(0f, 1f)
                    return padTop + chartH * (1f - norm)
                }

                fun ySecondary(v: Float): Float {
                    val norm = ((v / maxSecondary) * progress).coerceIn(0f, 1f)
                    return padTop + chartH * (1f - norm)
                }

                // Secondary series subtle dashed line
                if (showSecondarySeries && points.size >= 2) {
                    val secPath = Path()
                    points.forEachIndexed { idx, pt ->
                        val p = Offset(xFor(idx), ySecondary(pt.secondaryValue))
                        if (idx == 0) secPath.moveTo(p.x, p.y) else secPath.lineTo(p.x, p.y)
                    }
                    drawPath(
                        path = secPath,
                        color = secondaryColor.copy(alpha = 0.85f),
                        style = Stroke(
                            width = 2.dp.toPx(),
                            cap = StrokeCap.Round,
                            pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 8f), 0f)
                        )
                    )
                }

                // Primary area + smooth cubic spline
                val coords = points.mapIndexed { idx, pt -> Offset(xFor(idx), yPrimary(pt.primaryValue)) }
                if (coords.size >= 2) {
                    val linePath = Path().apply {
                        moveTo(coords.first().x, coords.first().y)
                        for (i in 0 until coords.lastIndex) {
                            val p0 = coords[i]
                            val p1 = coords[i + 1]
                            val midX = (p0.x + p1.x) / 2f
                            cubicTo(midX, p0.y, midX, p1.y, p1.x, p1.y)
                        }
                    }
                    val fillPath = Path().apply {
                        addPath(linePath)
                        lineTo(coords.last().x, padTop + chartH)
                        lineTo(coords.first().x, padTop + chartH)
                        close()
                    }
                    drawPath(
                        path = fillPath,
                        brush = Brush.verticalGradient(
                            colors = listOf(primaryColor.copy(alpha = 0.34f), Color.Transparent),
                            startY = padTop,
                            endY = padTop + chartH
                        )
                    )
                    drawPath(
                        path = linePath,
                        color = primaryColor,
                        style = Stroke(width = 2.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
                    )
                }

                // Active vertical crosshair cursor + data dots
                val activeCoord = coords[safeIndex]
                drawLine(
                    color = primaryColor.copy(alpha = 0.55f),
                    start = Offset(activeCoord.x, padTop),
                    end = Offset(activeCoord.x, padTop + chartH),
                    strokeWidth = 1.5.dp.toPx()
                )

                coords.forEachIndexed { idx, center ->
                    val isActive = idx == safeIndex
                    if (isActive) {
                        drawCircle(color = primaryColor.copy(alpha = 0.28f), radius = 10.dp.toPx(), center = center)
                    }
                    drawCircle(
                        color = if (isActive) primaryColor else GlassSurface,
                        radius = if (isActive) 5.dp.toPx() else 3.5.dp.toPx(),
                        center = center
                    )
                    drawCircle(
                        color = primaryColor,
                        radius = if (isActive) 5.dp.toPx() else 3.5.dp.toPx(),
                        center = center,
                        style = Stroke(width = 1.8.dp.toPx())
                    )
                }
            }
        }

        // Interactive X-axis month labels (tap-accessible fallback for TalkBack & precise selection)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 36.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            val step = if (points.size > 7) 2 else 1
            points.forEachIndexed { idx, pt ->
                if (idx % step == 0 || idx == points.lastIndex) {
                    val isSelected = idx == safeIndex
                    Text(
                        text = pt.label,
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                        ),
                        color = if (isSelected) primaryColor else InkMuted,
                        maxLines = 1,
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .clip(RoundedCornerShape(6.dp))
                            .clickable { selectedIdx = idx }
                            .padding(horizontal = 4.dp, vertical = 2.dp)
                    )
                }
            }
        }

        // Recharts-style Legend
        Row(
            horizontalArrangement = Arrangement.spacedBy(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            ChartLegendItem(label = primarySeriesLabel, color = primaryColor)
            if (showSecondarySeries) {
                ChartLegendItem(label = secondarySeriesLabel, color = secondaryColor)
            }
        }
    }
}

@Composable
fun LukuluGroupedBarChart(
    items: List<GroupedBarItem>,
    primarySeriesLabel: String,
    secondarySeriesLabel: String,
    primaryColor: Color = NeonLime,
    secondaryColor: Color = Color(0xFF64B5F6),
    emptyMessage: String = "No distribution or campaign entries yet.",
    modifier: Modifier = Modifier
) {
    if (items.isEmpty()) {
        ChartEmptyPlaceholder(message = emptyMessage, modifier = modifier)
        return
    }

    var selectedIdx by remember(items) { mutableIntStateOf((items.size - 1).coerceAtLeast(0)) }
    var animTarget by remember { mutableStateOf(0f) }
    LaunchedEffect(items) { animTarget = 1f }
    val progress by animateFloatAsState(
        targetValue = animTarget,
        animationSpec = tween(durationMillis = 280),
        label = "bar_chart_reveal"
    )

    val maxVal = remember(items) {
        items.maxOfOrNull { maxOf(it.primaryValue, it.secondaryValue) }?.coerceAtLeast(1f) ?: 1f
    }
    val safeIndex = selectedIdx.coerceIn(0, items.lastIndex)
    val activeItem = items[safeIndex]

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        // Tooltip readout for selected bar group
        Surface(
            color = CardSurfaceHigh,
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("bar_chart_tooltip_card")
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(activeItem.tooltipTitle, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Text(
                        text = "$primarySeriesLabel: ${activeItem.primaryFormatted}",
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                        color = primaryColor
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(secondarySeriesLabel, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Text(
                        text = activeItem.secondaryFormatted,
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                        color = secondaryColor
                    )
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(
                modifier = Modifier
                    .height(170.dp)
                    .padding(end = 8.dp),
                verticalArrangement = Arrangement.SpaceBetween,
                horizontalAlignment = Alignment.End
            ) {
                Text("${maxVal.roundToInt()}", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                Text("${(maxVal / 2f).roundToInt()}", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                Text("0", style = MaterialTheme.typography.labelSmall, color = InkMuted)
            }

            Canvas(
                modifier = Modifier
                    .weight(1f)
                    .height(170.dp)
                    .pointerInput(items) {
                        detectTapGestures { offset ->
                            val groupWidth = size.width / items.size.coerceAtLeast(1)
                            selectedIdx = (offset.x / groupWidth).toInt().coerceIn(0, items.lastIndex)
                        }
                    }
            ) {
                val padTop = 8.dp.toPx()
                val padBottom = 6.dp.toPx()
                val chartH = (size.height - padTop - padBottom).coerceAtLeast(1f)
                val dash = PathEffect.dashPathEffect(floatArrayOf(10f, 10f), 0f)

                listOf(0f, 0.5f, 1f).forEach { step ->
                    val y = padTop + chartH * step
                    drawLine(
                        color = BorderLine,
                        start = Offset(0f, y),
                        end = Offset(size.width, y),
                        strokeWidth = 1.dp.toPx(),
                        pathEffect = dash
                    )
                }

                val groupW = size.width / items.size.coerceAtLeast(1)
                val barW = (groupW * 0.28f).coerceIn(6.dp.toPx(), 20.dp.toPx())
                val gap = (barW * 0.25f).coerceAtLeast(3.dp.toPx())

                items.forEachIndexed { idx, item ->
                    val centerX = idx * groupW + groupW / 2f
                    if (idx == safeIndex) {
                        drawRoundRect(
                            color = Color.White.copy(alpha = 0.05f),
                            topLeft = Offset(idx * groupW + 2.dp.toPx(), 0f),
                            size = Size((groupW - 4.dp.toPx()).coerceAtLeast(1f), size.height),
                            cornerRadius = CornerRadius(8.dp.toPx(), 8.dp.toPx())
                        )
                    }

                    val h1 = ((item.primaryValue / maxVal) * progress).coerceIn(0f, 1f) * chartH
                    val h2 = ((item.secondaryValue / maxVal) * progress).coerceIn(0f, 1f) * chartH

                    if (h1 > 0f) {
                        drawRoundRect(
                            color = primaryColor,
                            topLeft = Offset(centerX - barW - gap / 2f, padTop + chartH - h1),
                            size = Size(barW, h1.coerceAtLeast(3.dp.toPx())),
                            cornerRadius = CornerRadius(4.dp.toPx(), 4.dp.toPx())
                        )
                    }
                    if (h2 > 0f) {
                        drawRoundRect(
                            color = secondaryColor,
                            topLeft = Offset(centerX + gap / 2f, padTop + chartH - h2),
                            size = Size(barW, h2.coerceAtLeast(3.dp.toPx())),
                            cornerRadius = CornerRadius(4.dp.toPx(), 4.dp.toPx())
                        )
                    }
                }
            }
        }

        // Category labels
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 28.dp),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            items.forEachIndexed { idx, item ->
                val isSelected = idx == safeIndex
                Text(
                    text = item.label,
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                    ),
                    color = if (isSelected) primaryColor else InkMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    textAlign = TextAlign.Center,
                    modifier = Modifier
                        .weight(1f)
                        .minimumInteractiveComponentSize()
                        .clickable { selectedIdx = idx }
                        .padding(vertical = 2.dp)
                )
            }
        }

        Row(
            horizontalArrangement = Arrangement.spacedBy(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            ChartLegendItem(label = primarySeriesLabel, color = primaryColor)
            ChartLegendItem(label = secondarySeriesLabel, color = secondaryColor)
        }
    }
}

@Composable
fun LukuluDonutBreakdownChart(
    segments: List<DonutSegmentItem>,
    centerLabel: String,
    centerValue: String,
    modifier: Modifier = Modifier
) {
    if (segments.isEmpty()) {
        ChartEmptyPlaceholder(message = "No catalog stage breakdown available.", modifier = modifier)
        return
    }

    var selectedIdx by remember(segments) { mutableIntStateOf(0) }
    val safeIndex = selectedIdx.coerceIn(0, segments.lastIndex)
    val total = remember(segments) { segments.sumOf { it.value }.coerceAtLeast(1) }

    var animTarget by remember { mutableStateOf(0f) }
    LaunchedEffect(segments) { animTarget = 1f }
    val progress by animateFloatAsState(
        targetValue = animTarget,
        animationSpec = tween(durationMillis = 300),
        label = "donut_chart_reveal"
    )

    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Box(
            modifier = Modifier.size(138.dp),
            contentAlignment = Alignment.Center
        ) {
            Canvas(
                modifier = Modifier
                    .fillMaxSize()
                    .pointerInput(segments) {
                        detectTapGestures { offset ->
                            val cx = size.width / 2f
                            val cy = size.height / 2f
                            val dx = offset.x - cx
                            val dy = offset.y - cy
                            val minDim = minOf(size.width, size.height).toFloat()
                            if (hypot(dx, dy) >= minDim * 0.18f) {
                                var deg = (atan2(dy, dx) * 180.0 / PI) + 90.0
                                if (deg < 0) deg += 360.0
                                var acc = 0.0
                                segments.forEachIndexed { idx, seg ->
                                    val sweep = (seg.value.toDouble() / total) * 360.0
                                    if (deg in acc..(acc + sweep)) {
                                        selectedIdx = idx
                                        return@detectTapGestures
                                    }
                                    acc += sweep
                                }
                            }
                        }
                    }
            ) {
                val strokeW = 20.dp.toPx()
                val inset = strokeW / 2f + 4.dp.toPx()
                val arcSize = Size(size.width - inset * 2, size.height - inset * 2)
                var startAngle = -90f
                val gapDeg = if (segments.size > 1) 3f else 0f

                segments.forEachIndexed { idx, seg ->
                    val rawSweep = (seg.value.toFloat() / total.toFloat()) * 360f * progress
                    val sweep = (rawSweep - gapDeg).coerceAtLeast(1f)
                    val isSelected = idx == safeIndex
                    drawArc(
                        color = seg.color,
                        startAngle = startAngle,
                        sweepAngle = sweep,
                        useCenter = false,
                        topLeft = Offset(inset, inset),
                        size = arcSize,
                        style = Stroke(
                            width = if (isSelected) strokeW + 4.dp.toPx() else strokeW,
                            cap = StrokeCap.Butt
                        )
                    )
                    startAngle += rawSweep
                }
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = centerValue,
                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                    color = InkPrimary
                )
                Text(
                    text = centerLabel,
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted
                )
            }
        }

        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            segments.forEachIndexed { idx, seg ->
                val isSelected = idx == safeIndex
                Surface(
                    color = if (isSelected) seg.color.copy(alpha = 0.14f) else CardSurfaceHigh,
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.dp, if (isSelected) seg.color else BorderLine),
                    modifier = Modifier
                        .fillMaxWidth()
                        .minimumInteractiveComponentSize()
                        .clickable { selectedIdx = idx }
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(8.dp)
                                    .clip(CircleShape)
                                    .background(seg.color)
                            )
                            Text(
                                text = seg.label,
                                style = MaterialTheme.typography.labelSmall,
                                color = InkPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Text(
                            text = "${seg.value} (${seg.sharePct}%)",
                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                            color = if (isSelected) seg.color else InkMuted
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ChartLegendItem(label: String, color: Color) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Box(
            modifier = Modifier
                .size(10.dp)
                .clip(CircleShape)
                .background(color)
        )
        Text(text = label, style = MaterialTheme.typography.labelSmall, color = InkMuted)
    }
}

@Composable
private fun ChartEmptyPlaceholder(
    message: String,
    modifier: Modifier = Modifier
) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(Icons.Default.BarChart, contentDescription = null, tint = InkMuted, modifier = Modifier.size(28.dp))
            Text(text = message, style = MaterialTheme.typography.bodySmall, color = InkMuted, textAlign = TextAlign.Center)
        }
    }
}
