package com.sentinel.memory.ui.memory

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import com.sentinel.memory.data.RetrofitClient
import com.sentinel.memory.repository.SentinelRepository

class MemoryViewModelFactory : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        val repository = SentinelRepository(RetrofitClient.api)
        return MemoryViewModel(repository) as T
    }
}
