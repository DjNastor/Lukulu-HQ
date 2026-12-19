package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CheckBox
import androidx.compose.material.icons.filled.CheckBoxOutlineBlank
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.connections.ConnectionIntentHelper
import com.example.data.TaskEntity
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.StatusPill
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.GlassSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen
import java.time.LocalDate

@Composable
fun CalendarTasksScreen(
    tasks: List<TaskEntity>,
    openCount: Int,
    doneCount: Int,
    searchQuery: String,
    statusFilter: String,
    orgFilter: String,
    onSearchChange: (String) -> Unit,
    onStatusFilterChange: (String) -> Unit,
    onOrgFilterChange: (String) -> Unit,
    onToggleTask: (TaskEntity) -> Unit,
    onDeleteTask: (String) -> Unit,
    onAddTask: (title: String, date: String, owner: String, notes: String, org: String) -> Unit,
    onMarkBatchDone: (List<String>) -> Unit,
    onExportIcs: () -> Unit
) {
    val context = LocalContext.current
    var showAddTaskDialog by remember { mutableStateOf(false) }
    val statusOptions = listOf("Open", "Done", "All")
    val orgOptions = listOf("All", "SAMRO Work", "CAPASSO", "SAMPRA", "Metadata", "Splits")

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentAlignment = Alignment.TopCenter
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 900.dp)
                .fillMaxSize()
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "CALENDAR & TASK QUEUE",
                            style = MaterialTheme.typography.headlineMedium,
                            color = InkPrimary
                        )
                        Text(
                            text = "$openCount open • $doneCount completed • ${tasks.size} matching",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted
                        )
                    }
                    OutlinedButton(
                        onClick = onExportIcs,
                        border = BorderStroke(1.dp, BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                        modifier = Modifier.testTag("calendar_export_ics_button")
                    ) {
                        Icon(Icons.Default.CalendarMonth, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Export ICS", style = MaterialTheme.typography.labelMedium)
                    }
                }

                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = onSearchChange,
                    placeholder = { Text("Filter tasks, tracks, or notes...") },
                    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = InkMuted) },
                    trailingIcon = {
                        if (searchQuery.isNotEmpty()) {
                            IconButton(onClick = { onSearchChange("") }) {
                                Icon(Icons.Default.Close, contentDescription = "Clear", tint = InkMuted)
                            }
                        }
                    },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("calendar_search_input")
                )

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    statusOptions.forEach { st ->
                        SelectablePill(
                            label = st,
                            selected = statusFilter == st,
                            onClick = { onStatusFilterChange(st) }
                        )
                    }
                    orgOptions.forEach { org ->
                        SelectablePill(
                            label = org,
                            selected = orgFilter == org,
                            onClick = { onOrgFilterChange(org) }
                        )
                    }
                }

                if (statusFilter != "Done" && tasks.any { it.status == "Open" }) {
                    Button(
                        onClick = {
                            onMarkBatchDone(tasks.filter { it.status == "Open" }.take(25).map { it.id })
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color.Black),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("mark_batch_done_button")
                    ) {
                        Text(
                            text = "Mark Next 25 Visible Tasks Done ✓",
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                }
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 88.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(tasks, key = { it.id }) { task ->
                    val isDone = task.status == "Done"
                    LukuluGlassCard(
                        modifier = Modifier
                            .testTag("task_card_${task.id}")
                            .clickable { onToggleTask(task) }
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = if (isDone) Icons.Default.CheckBox else Icons.Default.CheckBoxOutlineBlank,
                                contentDescription = "Toggle ${task.title}",
                                tint = if (isDone) SuccessGreen else NeonLime,
                                modifier = Modifier.size(22.dp)
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = task.title,
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        textDecoration = if (isDone) TextDecoration.LineThrough else TextDecoration.None
                                    ),
                                    color = if (isDone) InkMuted else InkPrimary,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                                if (task.notes.isNotBlank()) {
                                    Text(
                                        text = task.notes,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = InkMuted,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                Spacer(Modifier.height(6.dp))
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    StatusPill(
                                        text = task.date.ifBlank { "Unscheduled" },
                                        accentColor = LabelGold,
                                        backgroundColor = LabelGold.copy(alpha = 0.14f)
                                    )
                                    if (task.organization.isNotBlank()) {
                                        StatusPill(
                                            text = task.organization,
                                            accentColor = if (isDone) SuccessGreen else NeonLime
                                        )
                                    }
                                    Text(
                                        text = task.owner,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = InkMuted
                                    )
                                }
                            }
                            IconButton(
                                onClick = {
                                    ConnectionIntentHelper.insertCalendarEvent(
                                        context = context,
                                        title = task.title,
                                        description = "${task.organization} • ${task.notes}",
                                        isoDate = task.date
                                    )
                                }
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CalendarMonth,
                                    contentDescription = "Add to Google Calendar",
                                    tint = LabelGold
                                )
                            }
                            IconButton(
                                onClick = { onDeleteTask(task.id) },
                                modifier = Modifier.testTag("delete_task_${task.id}")
                            ) {
                                Icon(
                                    imageVector = Icons.Default.DeleteOutline,
                                    contentDescription = "Delete task",
                                    tint = DangerCoral
                                )
                            }
                        }
                    }
                }
            }
        }

        FloatingActionButton(
            onClick = { showAddTaskDialog = true },
            containerColor = NeonLime,
            contentColor = Color.Black,
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(20.dp)
                .testTag("calendar_add_task_fab")
        ) {
            Icon(Icons.Default.Add, contentDescription = "Add task")
        }
    }

    if (showAddTaskDialog) {
        AddTaskDialog(
            onDismiss = { showAddTaskDialog = false },
            onSave = { title, date, owner, notes, org ->
                onAddTask(title, date, owner, notes, org)
                showAddTaskDialog = false
            }
        )
    }
}

@Composable
private fun AddTaskDialog(
    onDismiss: () -> Unit,
    onSave: (title: String, date: String, owner: String, notes: String, org: String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var date by remember { mutableStateOf(LocalDate.now().toString()) }
    var owner by remember { mutableStateOf("DJ Nastor") }
    var notes by remember { mutableStateOf("") }
    var org by remember { mutableStateOf("SAMRO Work") }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Add Automation Task", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Task Title *") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = date,
                        onValueChange = { date = it },
                        label = { Text("Due Date") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = owner,
                        onValueChange = { owner = it },
                        label = { Text("Owner") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                }
                OutlinedTextField(
                    value = org,
                    onValueChange = { org = it },
                    label = { Text("Organization / Source") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Notes") },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End
                ) {
                    OutlinedButton(onClick = onDismiss) {
                        Text("Cancel", color = InkPrimary)
                    }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { onSave(title, date, owner, notes, org) },
                        enabled = title.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black)
                    ) {
                        Text("Add Task")
                    }
                }
            }
        }
    }
}
