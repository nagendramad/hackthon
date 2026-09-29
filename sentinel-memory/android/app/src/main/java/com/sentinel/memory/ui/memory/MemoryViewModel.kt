package com.sentinel.memory.ui.memory

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentinel.memory.model.MemoryVisualization
import com.sentinel.memory.repository.SentinelRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class MemoryViewModel(private val repository: SentinelRepository) : ViewModel() {
    private val _visualization = MutableStateFlow<MemoryVisualization?>(null)
    val visualization: StateFlow<MemoryVisualization?> = _visualization

    init {
        loadVisualization()
    }

    fun loadVisualization() {
        viewModelScope.launch {
            try {
                _visualization.value = repository.getVisualization()
            } catch (e: Exception) {
                _visualization.value = null
            }
        }
    }
}
