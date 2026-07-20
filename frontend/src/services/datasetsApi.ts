import api from './api';

export interface Dataset {
  id: number;
  project_id: number;
  name: string;
  file_path: string;
  file_size_bytes: number;
  num_rows: number | null;
  num_columns: number | null;
  created_at: string;
}

export interface DatasetPreview {
  id: number;
  name: string;
  total_rows: number;
  columns: string[];
  data: Record<string, any>[];
}

export interface EDAData {
  dataset_id: number;
  total_rows: number;
  total_columns: number;
  missing_values: Array<{ column: string; missing_count: number; missing_percentage: number }>;
  distributions: Array<{ column: string; type: string; labels: string[]; counts: number[] }>;
  correlations: Array<{ feature_x: string; feature_y: string; value: number }>;
}

export const datasetsApi = {
  getDatasets: async (projectId: number): Promise<Dataset[]> => {
    const response = await api.get(`/projects/${projectId}/datasets`);
    return response.data;
  },

  uploadDataset: async (projectId: number, file: File): Promise<Dataset> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post(`/projects/${projectId}/datasets`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getDatasetPreview: async (id: number, page: number = 1, pageSize: number = 10): Promise<DatasetPreview> => {
    const response = await api.get(`/datasets/${id}/preview`, {
      params: { page, page_size: pageSize }
    });
    return response.data;
  },

  getDatasetEDA: async (id: number): Promise<EDAData> => {
    const response = await api.get(`/datasets/${id}/eda`);
    return response.data;
  },

  deleteDataset: async (id: number): Promise<void> => {
    await api.delete(`/datasets/${id}`);
  },
};
