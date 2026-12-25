export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      alert_rules: {
        Row: {
          channels: Json | null
          condition: string
          cooldown_minutes: number | null
          created_at: string | null
          description: string | null
          id: string
          is_enabled: boolean | null
          last_triggered: string | null
          metric_name: string
          name: string
          organization_id: string
          severity: string | null
          site_id: string
          threshold: number
          updated_at: string | null
          window_minutes: number | null
        }
        ComputedFields: never
        Insert: {
          channels?: Json | null
          condition: string
          cooldown_minutes?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_enabled?: boolean | null
          last_triggered?: string | null
          metric_name: string
          name: string
          organization_id: string
          severity?: string | null
          site_id: string
          threshold: number
          updated_at?: string | null
          window_minutes?: number | null
        }
        Update: {
          channels?: Json | null
          condition?: string
          cooldown_minutes?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_enabled?: boolean | null
          last_triggered?: string | null
          metric_name?: string
          name?: string
          organization_id?: string
          severity?: string | null
          site_id?: string
          threshold?: number
          updated_at?: string | null
          window_minutes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "alert_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_rules_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      alerts: {
        Row: {
          acknowledged_by: string | null
          alert_rule_id: string | null
          channels_notified: Json | null
          created_at: string | null
          id: string
          is_acknowledged: boolean | null
          message: string | null
          metric_name: string | null
          metric_value: number | null
          organization_id: string
          resolved_at: string | null
          severity: string
          site_id: string
          threshold: number | null
          title: string
          triggered_at: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_by?: string | null
          alert_rule_id?: string | null
          channels_notified?: Json | null
          created_at?: string | null
          id?: string
          is_acknowledged?: boolean | null
          message?: string | null
          metric_name?: string | null
          metric_value?: number | null
          organization_id: string
          resolved_at?: string | null
          severity: string
          site_id: string
          threshold?: number | null
          title: string
          triggered_at?: string
        }
        Update: {
          acknowledged_by?: string | null
          alert_rule_id?: string | null
          channels_notified?: Json | null
          created_at?: string | null
          id?: string
          is_acknowledged?: boolean | null
          message?: string | null
          metric_name?: string | null
          metric_value?: number | null
          organization_id?: string
          resolved_at?: string | null
          severity?: string
          site_id?: string
          threshold?: number | null
          title?: string
          triggered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_alert_rule_id_fkey"
            columns: ["alert_rule_id"]
            isOneToOne: false
            referencedRelation: "alert_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      anomalies: {
        Row: {
          actual_value: number | null
          anomaly_score: number
          created_at: string | null
          details: Json | null
          detected_at: string
          dimensions: Json | null
          expected_value: number | null
          explanation: string | null
          id: string
          is_acknowledged: boolean | null
          metric_name: string
          resolved_at: string | null
          severity: string
          site_id: string
          z_score: number | null
        }
        ComputedFields: never
        Insert: {
          actual_value?: number | null
          anomaly_score: number
          created_at?: string | null
          details?: Json | null
          detected_at?: string
          dimensions?: Json | null
          expected_value?: number | null
          explanation?: string | null
          id?: string
          is_acknowledged?: boolean | null
          metric_name: string
          resolved_at?: string | null
          severity: string
          site_id: string
          z_score?: number | null
        }
        Update: {
          actual_value?: number | null
          anomaly_score?: number
          created_at?: string | null
          details?: Json | null
          detected_at?: string
          dimensions?: Json | null
          expected_value?: number | null
          explanation?: string | null
          id?: string
          is_acknowledged?: boolean | null
          metric_name?: string
          resolved_at?: string | null
          severity?: string
          site_id?: string
          z_score?: number | null
        }
        Relationships: []
      }
      api_endpoints: {
        Row: {
          avg_duration_ms: number | null
          created_at: string | null
          error_rate: number | null
          first_seen_at: string
          id: string
          last_seen_at: string
          method: string
          normalized_path: string
          p50_duration_ms: number | null
          p95_duration_ms: number | null
          p99_duration_ms: number | null
          request_count: number | null
          site_id: string
          status_codes: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avg_duration_ms?: number | null
          created_at?: string | null
          error_rate?: number | null
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          method: string
          normalized_path: string
          p50_duration_ms?: number | null
          p95_duration_ms?: number | null
          p99_duration_ms?: number | null
          request_count?: number | null
          site_id: string
          status_codes?: Json | null
          updated_at?: string | null
        }
        Update: {
          avg_duration_ms?: number | null
          created_at?: string | null
          error_rate?: number | null
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          method?: string
          normalized_path?: string
          p50_duration_ms?: number | null
          p95_duration_ms?: number | null
          p99_duration_ms?: number | null
          request_count?: number | null
          site_id?: string
          status_codes?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          key_preview: string
          key_type: string
          label: string | null
          last_used_at: string | null
          organization_id: string
          permissions: Json | null
          revoked_at: string | null
          site_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          key_preview: string
          key_type: string
          label?: string | null
          last_used_at?: string | null
          organization_id: string
          permissions?: Json | null
          revoked_at?: string | null
          site_id?: string | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          key_preview?: string
          key_type?: string
          label?: string | null
          last_used_at?: string | null
          organization_id?: string
          permissions?: Json | null
          revoked_at?: string | null
          site_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_keys_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      apk_builds: {
        Row: {
          admob_banner_id: string | null
          admob_interstitial_id: string | null
          app_name: string
          artifact_path: string | null
          artifact_url: string | null
          build_aab: boolean | null
          created_at: string
          download_url: string | null
          enable_admob: boolean | null
          enable_analytics: boolean | null
          enable_cookies: boolean | null
          enable_offline: boolean | null
          enable_push: boolean | null
          error_message: string | null
          file_name: string | null
          firebase_server_key: string | null
          github_run_id: string | null
          icon_url: string | null
          id: string
          offline_message: string | null
          package_name: string | null
          platform: string
          proxy_enabled: boolean
          proxy_host: string | null
          proxy_password: string | null
          proxy_port: number | null
          proxy_type: string | null
          proxy_username: string | null
          splash_color: string | null
          status: Database["public"]["Enums"]["build_status"]
          status_bar_color: string | null
          storage_path: string | null
          tier: string | null
          updated_at: string
          user_id: string | null
          website_url: string
        }
        ComputedFields: never
        Insert: {
          admob_banner_id?: string | null
          admob_interstitial_id?: string | null
          app_name: string
          artifact_path?: string | null
          artifact_url?: string | null
          build_aab?: boolean | null
          created_at?: string
          download_url?: string | null
          enable_admob?: boolean | null
          enable_analytics?: boolean | null
          enable_cookies?: boolean | null
          enable_offline?: boolean | null
          enable_push?: boolean | null
          error_message?: string | null
          file_name?: string | null
          firebase_server_key?: string | null
          github_run_id?: string | null
          icon_url?: string | null
          id?: string
          offline_message?: string | null
          package_name?: string | null
          platform?: string
          proxy_enabled?: boolean
          proxy_host?: string | null
          proxy_password?: string | null
          proxy_port?: number | null
          proxy_type?: string | null
          proxy_username?: string | null
          splash_color?: string | null
          status?: Database["public"]["Enums"]["build_status"]
          status_bar_color?: string | null
          storage_path?: string | null
          tier?: string | null
          updated_at?: string
          user_id?: string | null
          website_url: string
        }
        Update: {
          admob_banner_id?: string | null
          admob_interstitial_id?: string | null
          app_name?: string
          artifact_path?: string | null
          artifact_url?: string | null
          build_aab?: boolean | null
          created_at?: string
          download_url?: string | null
          enable_admob?: boolean | null
          enable_analytics?: boolean | null
          enable_cookies?: boolean | null
          enable_offline?: boolean | null
          enable_push?: boolean | null
          error_message?: string | null
          file_name?: string | null
          firebase_server_key?: string | null
          github_run_id?: string | null
          icon_url?: string | null
          id?: string
          offline_message?: string | null
          package_name?: string | null
          platform?: string
          proxy_enabled?: boolean
          proxy_host?: string | null
          proxy_password?: string | null
          proxy_port?: number | null
          proxy_type?: string | null
          proxy_username?: string | null
          splash_color?: string | null
          status?: Database["public"]["Enums"]["build_status"]
          status_bar_color?: string | null
          storage_path?: string | null
          tier?: string | null
          updated_at?: string
          user_id?: string | null
          website_url?: string
        }
        Relationships: []
      }
      baselines: {
        Row: {
          bucket_value: number
          created_at: string | null
          dimensions: Json | null
          ewma_value: number | null
          id: string
          last_updated: string | null
          max_value: number | null
          mean: number
          metric_name: string
          min_value: number | null
          sample_count: number | null
          site_id: string
          stddev: number
          time_bucket: string
        }
        ComputedFields: never
        Insert: {
          bucket_value: number
          created_at?: string | null
          dimensions?: Json | null
          ewma_value?: number | null
          id?: string
          last_updated?: string | null
          max_value?: number | null
          mean: number
          metric_name: string
          min_value?: number | null
          sample_count?: number | null
          site_id: string
          stddev: number
          time_bucket: string
        }
        Update: {
          bucket_value?: number
          created_at?: string | null
          dimensions?: Json | null
          ewma_value?: number | null
          id?: string
          last_updated?: string | null
          max_value?: number | null
          mean?: number
          metric_name?: string
          min_value?: number | null
          sample_count?: number | null
          site_id?: string
          stddev?: number
          time_bucket?: string
        }
        Relationships: []
      }
      blockchain_access_grants: {
        Row: {
          block_hash: string
          block_number: number
          contract_address: string
          created_at: string
          document_id: string
          event_type: string
          expires_at: number | null
          id: string
          indexed_at: string
          is_active: boolean
          on_chain_timestamp: number | null
          owner_wallet: string
          transaction_hash: string
          viewer_wallet: string
        }
        ComputedFields: never
        Insert: {
          block_hash: string
          block_number: number
          contract_address: string
          created_at?: string
          document_id: string
          event_type?: string
          expires_at?: number | null
          id?: string
          indexed_at?: string
          is_active?: boolean
          on_chain_timestamp?: number | null
          owner_wallet: string
          transaction_hash: string
          viewer_wallet: string
        }
        Update: {
          block_hash?: string
          block_number?: number
          contract_address?: string
          created_at?: string
          document_id?: string
          event_type?: string
          expires_at?: number | null
          id?: string
          indexed_at?: string
          is_active?: boolean
          on_chain_timestamp?: number | null
          owner_wallet?: string
          transaction_hash?: string
          viewer_wallet?: string
        }
        Relationships: []
      }
      blockchain_blocks: {
        Row: {
          block_index: number
          created_at: string
          data: NonNullable<Json>
          hash: string
          nonce: number
          previous_hash: string
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          block_index: number
          created_at?: string
          data: NonNullable<Json>
          hash: string
          nonce: number
          previous_hash: string
          timestamp?: string
        }
        Update: {
          block_index?: number
          created_at?: string
          data?: NonNullable<Json>
          hash?: string
          nonce?: number
          previous_hash?: string
          timestamp?: string
        }
        Relationships: []
      }
      blockchain_document_registry: {
        Row: {
          block_hash: string
          block_number: number
          content_hash: string | null
          contract_address: string
          contract_version: string
          created_at: string
          document_id: string | null
          document_name: string | null
          document_type: string | null
          event_type: string
          file_hash: string | null
          id: string
          indexed_at: string
          ipfs_cid: string | null
          ipfs_metadata_cid: string | null
          ipfs_url: string | null
          issuer_name: string | null
          merkle_root: string | null
          on_chain_timestamp: number | null
          transaction_hash: string
          verified_document_id: string | null
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          block_hash: string
          block_number: number
          content_hash?: string | null
          contract_address: string
          contract_version?: string
          created_at?: string
          document_id?: string | null
          document_name?: string | null
          document_type?: string | null
          event_type?: string
          file_hash?: string | null
          id?: string
          indexed_at?: string
          ipfs_cid?: string | null
          ipfs_metadata_cid?: string | null
          ipfs_url?: string | null
          issuer_name?: string | null
          merkle_root?: string | null
          on_chain_timestamp?: number | null
          transaction_hash: string
          verified_document_id?: string | null
          wallet_address: string
        }
        Update: {
          block_hash?: string
          block_number?: number
          content_hash?: string | null
          contract_address?: string
          contract_version?: string
          created_at?: string
          document_id?: string | null
          document_name?: string | null
          document_type?: string | null
          event_type?: string
          file_hash?: string | null
          id?: string
          indexed_at?: string
          ipfs_cid?: string | null
          ipfs_metadata_cid?: string | null
          ipfs_url?: string | null
          issuer_name?: string | null
          merkle_root?: string | null
          on_chain_timestamp?: number | null
          transaction_hash?: string
          verified_document_id?: string | null
          wallet_address?: string
        }
        Relationships: []
      }
      blockchain_merkle_documents: {
        Row: {
          block_hash: string
          block_number: number
          content_hash: string | null
          contract_address: string
          created_at: string
          document_name: string | null
          document_type: string | null
          event_type: string
          file_hash: string | null
          id: string
          indexed_at: string
          ipfs_cid: string | null
          ipfs_metadata_cid: string | null
          ipfs_url: string | null
          issuer_name: string | null
          merkle_root: string
          on_chain_timestamp: number | null
          total_chunks: number | null
          total_tokens: number | null
          transaction_hash: string
          verified_document_id: string | null
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          block_hash: string
          block_number: number
          content_hash?: string | null
          contract_address: string
          created_at?: string
          document_name?: string | null
          document_type?: string | null
          event_type?: string
          file_hash?: string | null
          id?: string
          indexed_at?: string
          ipfs_cid?: string | null
          ipfs_metadata_cid?: string | null
          ipfs_url?: string | null
          issuer_name?: string | null
          merkle_root: string
          on_chain_timestamp?: number | null
          total_chunks?: number | null
          total_tokens?: number | null
          transaction_hash: string
          verified_document_id?: string | null
          wallet_address: string
        }
        Update: {
          block_hash?: string
          block_number?: number
          content_hash?: string | null
          contract_address?: string
          created_at?: string
          document_name?: string | null
          document_type?: string | null
          event_type?: string
          file_hash?: string | null
          id?: string
          indexed_at?: string
          ipfs_cid?: string | null
          ipfs_metadata_cid?: string | null
          ipfs_url?: string | null
          issuer_name?: string | null
          merkle_root?: string
          on_chain_timestamp?: number | null
          total_chunks?: number | null
          total_tokens?: number | null
          transaction_hash?: string
          verified_document_id?: string | null
          wallet_address?: string
        }
        Relationships: []
      }
      blockchain_user_registrations: {
        Row: {
          block_hash: string
          block_number: number
          contract_address: string
          created_at: string
          event_type: string
          id: string
          indexed_at: string
          ipfs_cid: string | null
          on_chain_timestamp: number | null
          phone_hash: string | null
          profession: string | null
          transaction_hash: string
          user_name: string | null
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          block_hash: string
          block_number: number
          contract_address: string
          created_at?: string
          event_type?: string
          id?: string
          indexed_at?: string
          ipfs_cid?: string | null
          on_chain_timestamp?: number | null
          phone_hash?: string | null
          profession?: string | null
          transaction_hash: string
          user_name?: string | null
          wallet_address: string
        }
        Update: {
          block_hash?: string
          block_number?: number
          contract_address?: string
          created_at?: string
          event_type?: string
          id?: string
          indexed_at?: string
          ipfs_cid?: string | null
          on_chain_timestamp?: number | null
          phone_hash?: string | null
          profession?: string | null
          transaction_hash?: string
          user_name?: string | null
          wallet_address?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_name: string
          category: string
          content: string
          created_at: string
          excerpt: string
          featured_image: string | null
          id: string
          is_published: boolean
          meta_description: string | null
          published_at: string | null
          slug: string
          tags: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          category?: string
          content: string
          created_at?: string
          excerpt: string
          featured_image?: string | null
          id?: string
          is_published?: boolean
          meta_description?: string | null
          published_at?: string | null
          slug: string
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          category?: string
          content?: string
          created_at?: string
          excerpt?: string
          featured_image?: string | null
          id?: string
          is_published?: boolean
          meta_description?: string | null
          published_at?: string | null
          slug?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      booking_messages: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          message: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          message: string
          sender_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          message?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "mentorship_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      build_queue: {
        Row: {
          build_id: string
          completed_at: string | null
          created_at: string
          id: string
          position: number | null
          started_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          build_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          position?: number | null
          started_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          build_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          position?: number | null
          started_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      coin_balances: {
        Row: {
          balance: number
          created_at: string
          id: string
          total_earned: number
          total_spent: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          reference_id: string | null
          status: string
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          reference_id?: string | null
          status?: string
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          reference_id?: string | null
          status?: string
          type?: Database["public"]["Enums"]["transaction_type"]
          user_id?: string
        }
        Relationships: []
      }
      daily_metrics: {
        Row: {
          avg_value: number | null
          count: number | null
          created_at: string | null
          day: string
          dimensions: Json | null
          id: string
          max_value: number | null
          metric_name: string
          min_value: number | null
          p50_value: number | null
          p95_value: number | null
          p99_value: number | null
          site_id: string
          sum_value: number | null
          unique_sessions: number | null
          unique_visitors: number | null
        }
        ComputedFields: never
        Insert: {
          avg_value?: number | null
          count?: number | null
          created_at?: string | null
          day: string
          dimensions?: Json | null
          id?: string
          max_value?: number | null
          metric_name: string
          min_value?: number | null
          p50_value?: number | null
          p95_value?: number | null
          p99_value?: number | null
          site_id: string
          sum_value?: number | null
          unique_sessions?: number | null
          unique_visitors?: number | null
        }
        Update: {
          avg_value?: number | null
          count?: number | null
          created_at?: string | null
          day?: string
          dimensions?: Json | null
          id?: string
          max_value?: number | null
          metric_name?: string
          min_value?: number | null
          p50_value?: number | null
          p95_value?: number | null
          p99_value?: number | null
          site_id?: string
          sum_value?: number | null
          unique_sessions?: number | null
          unique_visitors?: number | null
        }
        Relationships: []
      }
      demo_chain_wallets: {
        Row: {
          created_at: string
          display_balance: string | null
          id: string
          label: string | null
          network: string
          owner_id: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_balance?: string | null
          id?: string
          label?: string | null
          network?: string
          owner_id: string
          wallet_address: string
        }
        Update: {
          created_at?: string
          display_balance?: string | null
          id?: string
          label?: string | null
          network?: string
          owner_id?: string
          wallet_address?: string
        }
        Relationships: []
      }
      demo_process_steps: {
        Row: {
          assignee_name: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          data: Json | null
          description: string | null
          id: string
          process_id: string
          status: string
          step_index: number
          title: string
          updated_at: string
          verification_notes: string | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          assignee_name?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          data?: Json | null
          description?: string | null
          id?: string
          process_id: string
          status?: string
          step_index: number
          title: string
          updated_at?: string
          verification_notes?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          assignee_name?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          data?: Json | null
          description?: string | null
          id?: string
          process_id?: string
          status?: string
          step_index?: number
          title?: string
          updated_at?: string
          verification_notes?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demo_process_steps_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "demo_processes"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_processes: {
        Row: {
          created_at: string
          description: string | null
          entity_ref: string | null
          entity_type: string
          id: string
          name: string
          owner_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          entity_ref?: string | null
          entity_type?: string
          id?: string
          name: string
          owner_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          entity_ref?: string | null
          entity_type?: string
          id?: string
          name?: string
          owner_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      demo_user_registry: {
        Row: {
          id: string
          ipfs_cid: string | null
          name: string
          owner_id: string
          phone_hash: string | null
          profession: string | null
          registered_at: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          ipfs_cid?: string | null
          name: string
          owner_id: string
          phone_hash?: string | null
          profession?: string | null
          registered_at?: string
          wallet_address: string
        }
        Update: {
          id?: string
          ipfs_cid?: string | null
          name?: string
          owner_id?: string
          phone_hash?: string | null
          profession?: string | null
          registered_at?: string
          wallet_address?: string
        }
        Relationships: []
      }
      document_jobs: {
        Row: {
          attempt_count: number
          coins_charged: number
          created_at: string
          dead_lettered: boolean
          document_id: string | null
          error_message: string | null
          file_name: string
          id: string
          idempotency_key: string | null
          max_attempts: number
          mime_type: string | null
          mode: string
          org_id: string | null
          pricing_tier: string
          result: Json | null
          status: string
          storage_path: string
          tracking_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          coins_charged?: number
          created_at?: string
          dead_lettered?: boolean
          document_id?: string | null
          error_message?: string | null
          file_name: string
          id?: string
          idempotency_key?: string | null
          max_attempts?: number
          mime_type?: string | null
          mode: string
          org_id?: string | null
          pricing_tier?: string
          result?: Json | null
          status?: string
          storage_path: string
          tracking_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attempt_count?: number
          coins_charged?: number
          created_at?: string
          dead_lettered?: boolean
          document_id?: string | null
          error_message?: string | null
          file_name?: string
          id?: string
          idempotency_key?: string | null
          max_attempts?: number
          mime_type?: string | null
          mode?: string
          org_id?: string | null
          pricing_tier?: string
          result?: Json | null
          status?: string
          storage_path?: string
          tracking_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_jobs_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "verified_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_jobs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "trust_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      errors: {
        Row: {
          browser: string | null
          colno: number | null
          created_at: string | null
          error_type: string | null
          filename: string | null
          fingerprint: string
          id: string
          is_unhandled: boolean | null
          lineno: number | null
          message: string | null
          os: string | null
          release_version: string | null
          route: string | null
          session_id: string | null
          site_id: string
          stack_trace: string | null
          timestamp: string
          url: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          colno?: number | null
          created_at?: string | null
          error_type?: string | null
          filename?: string | null
          fingerprint: string
          id?: string
          is_unhandled?: boolean | null
          lineno?: number | null
          message?: string | null
          os?: string | null
          release_version?: string | null
          route?: string | null
          session_id?: string | null
          site_id: string
          stack_trace?: string | null
          timestamp?: string
          url?: string | null
          visitor_id?: string | null
        }
        Update: {
          browser?: string | null
          colno?: number | null
          created_at?: string | null
          error_type?: string | null
          filename?: string | null
          fingerprint?: string
          id?: string
          is_unhandled?: boolean | null
          lineno?: number | null
          message?: string | null
          os?: string | null
          release_version?: string | null
          route?: string | null
          session_id?: string | null
          site_id?: string
          stack_trace?: string | null
          timestamp?: string
          url?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string | null
          event_type: string
          id: string
          metadata: Json | null
          route: string | null
          session_id: string | null
          site_id: string
          timestamp: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
          route?: string | null
          session_id?: string | null
          site_id: string
          timestamp?: string
          visitor_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          route?: string | null
          session_id?: string | null
          site_id?: string
          timestamp?: string
          visitor_id?: string | null
        }
        Relationships: []
      }
      forensic_reports: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          explanation_summary: string | null
          file_name: string | null
          file_path: string | null
          file_size: number | null
          file_type: string | null
          flags: Json | null
          full_report: Json | null
          id: string
          mode: string | null
          risk_level: string | null
          risk_score: number | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          explanation_summary?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          flags?: Json | null
          full_report?: Json | null
          id?: string
          mode?: string | null
          risk_level?: string | null
          risk_score?: number | null
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          explanation_summary?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          flags?: Json | null
          full_report?: Json | null
          id?: string
          mode?: string | null
          risk_level?: string | null
          risk_score?: number | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      hourly_metrics: {
        Row: {
          avg_value: number | null
          count: number | null
          created_at: string | null
          dimensions: Json | null
          hour: string
          id: string
          max_value: number | null
          metric_name: string
          min_value: number | null
          p50_value: number | null
          p95_value: number | null
          p99_value: number | null
          site_id: string
          sum_value: number | null
          unique_sessions: number | null
          unique_visitors: number | null
        }
        ComputedFields: never
        Insert: {
          avg_value?: number | null
          count?: number | null
          created_at?: string | null
          dimensions?: Json | null
          hour: string
          id?: string
          max_value?: number | null
          metric_name: string
          min_value?: number | null
          p50_value?: number | null
          p95_value?: number | null
          p99_value?: number | null
          site_id: string
          sum_value?: number | null
          unique_sessions?: number | null
          unique_visitors?: number | null
        }
        Update: {
          avg_value?: number | null
          count?: number | null
          created_at?: string | null
          dimensions?: Json | null
          hour?: string
          id?: string
          max_value?: number | null
          metric_name?: string
          min_value?: number | null
          p50_value?: number | null
          p95_value?: number | null
          p99_value?: number | null
          site_id?: string
          sum_value?: number | null
          unique_sessions?: number | null
          unique_visitors?: number | null
        }
        Relationships: []
      }
      learning_request_responses: {
        Row: {
          created_at: string
          id: string
          message: string
          proposed_rate: number | null
          request_id: string
          responder_id: string
          responder_name: string
          responder_skills: string[]
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          proposed_rate?: number | null
          request_id: string
          responder_id: string
          responder_name: string
          responder_skills?: string[]
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          proposed_rate?: number | null
          request_id?: string
          responder_id?: string
          responder_name?: string
          responder_skills?: string[]
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_request_responses_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "learning_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_requests: {
        Row: {
          budget_max: number | null
          budget_min: number | null
          created_at: string
          description: string
          id: string
          preferred_duration: string | null
          request_type: Database["public"]["Enums"]["learning_request_type"]
          skills: string[]
          status: Database["public"]["Enums"]["learning_request_status"]
          title: string
          updated_at: string
          urgency: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          budget_max?: number | null
          budget_min?: number | null
          created_at?: string
          description: string
          id?: string
          preferred_duration?: string | null
          request_type?: Database["public"]["Enums"]["learning_request_type"]
          skills?: string[]
          status?: Database["public"]["Enums"]["learning_request_status"]
          title: string
          updated_at?: string
          urgency?: string | null
          user_id: string
        }
        Update: {
          budget_max?: number | null
          budget_min?: number | null
          created_at?: string
          description?: string
          id?: string
          preferred_duration?: string | null
          request_type?: Database["public"]["Enums"]["learning_request_type"]
          skills?: string[]
          status?: Database["public"]["Enums"]["learning_request_status"]
          title?: string
          updated_at?: string
          urgency?: string | null
          user_id?: string
        }
        Relationships: []
      }
      meeting_documents: {
        Row: {
          created_at: string
          embedding: string | null
          extracted_text: string
          file_name: string | null
          file_type: string | null
          id: string
          meeting_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          embedding?: string | null
          extracted_text: string
          file_name?: string | null
          file_type?: string | null
          id?: string
          meeting_id: string
        }
        Update: {
          created_at?: string
          embedding?: string | null
          extracted_text?: string
          file_name?: string | null
          file_type?: string | null
          id?: string
          meeting_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_documents_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          action_items: string | null
          created_at: string
          decisions: string | null
          id: string
          summary: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_items?: string | null
          created_at?: string
          decisions?: string | null
          id?: string
          summary?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_items?: string | null
          created_at?: string
          decisions?: string | null
          id?: string
          summary?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      mentors: {
        Row: {
          avatar_url: string | null
          bio: string
          calendly_url: string | null
          created_at: string
          experience_years: number
          expertise: string[]
          hourly_rate: number
          id: string
          is_active: boolean
          is_verified: boolean
          linkedin_url: string | null
          name: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio: string
          calendly_url?: string | null
          created_at?: string
          experience_years?: number
          expertise?: string[]
          hourly_rate: number
          id?: string
          is_active?: boolean
          is_verified?: boolean
          linkedin_url?: string | null
          name: string
          title: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string
          calendly_url?: string | null
          created_at?: string
          experience_years?: number
          expertise?: string[]
          hourly_rate?: number
          id?: string
          is_active?: boolean
          is_verified?: boolean
          linkedin_url?: string | null
          name?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      mentorship_bookings: {
        Row: {
          created_at: string
          duration_minutes: number
          id: string
          meeting_link: string | null
          meeting_type: string
          mentor_id: string
          notes: string | null
          scheduled_at: string
          status: string
          topic_id: string
          total_price: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_minutes?: number
          id?: string
          meeting_link?: string | null
          meeting_type?: string
          mentor_id: string
          notes?: string | null
          scheduled_at: string
          status?: string
          topic_id: string
          total_price: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number
          id?: string
          meeting_link?: string | null
          meeting_type?: string
          mentor_id?: string
          notes?: string | null
          scheduled_at?: string
          status?: string
          topic_id?: string
          total_price?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_bookings_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mentorship_bookings_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "mentorship_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_topics: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      network_requests: {
        Row: {
          created_at: string | null
          duration_ms: number | null
          error_type: string | null
          id: string
          initiator_type: string | null
          is_success: boolean | null
          method: string
          normalized_path: string | null
          request_size: number | null
          response_size: number | null
          session_id: string | null
          site_id: string
          status_code: number | null
          timestamp: string
          url: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          duration_ms?: number | null
          error_type?: string | null
          id?: string
          initiator_type?: string | null
          is_success?: boolean | null
          method: string
          normalized_path?: string | null
          request_size?: number | null
          response_size?: number | null
          session_id?: string | null
          site_id: string
          status_code?: number | null
          timestamp?: string
          url?: string | null
          visitor_id?: string | null
        }
        Update: {
          created_at?: string | null
          duration_ms?: number | null
          error_type?: string | null
          id?: string
          initiator_type?: string | null
          is_success?: boolean | null
          method?: string
          normalized_path?: string | null
          request_size?: number | null
          response_size?: number | null
          session_id?: string | null
          site_id?: string
          status_code?: number | null
          timestamp?: string
          url?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      organization_members: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          role: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          role?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          role?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string | null
          id: string
          name: string
          plan: string | null
          slug: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          plan?: string | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          plan?: string | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string | null
          duration_ms: number | null
          id: string
          is_spa_nav: boolean | null
          load_time_ms: number | null
          referrer: string | null
          route: string | null
          session_id: string | null
          site_id: string
          timestamp: string
          title: string | null
          url: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          is_spa_nav?: boolean | null
          load_time_ms?: number | null
          referrer?: string | null
          route?: string | null
          session_id?: string | null
          site_id: string
          timestamp?: string
          title?: string | null
          url?: string | null
          visitor_id?: string | null
        }
        Update: {
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          is_spa_nav?: boolean | null
          load_time_ms?: number | null
          referrer?: string | null
          route?: string | null
          session_id?: string | null
          site_id?: string
          timestamp?: string
          title?: string | null
          url?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      partner_profiles: {
        Row: {
          created_at: string | null
          is_partner: boolean | null
          partner_code: string | null
          status: string | null
          updated_at: string | null
          user_id: string
          wallet_balance: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          is_partner?: boolean | null
          partner_code?: string | null
          status?: string | null
          updated_at?: string | null
          user_id: string
          wallet_balance?: number | null
        }
        Update: {
          created_at?: string | null
          is_partner?: boolean | null
          partner_code?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string
          wallet_balance?: number | null
        }
        Relationships: []
      }
      partner_purchases: {
        Row: {
          applied_partner_code: string | null
          buyer_id: string | null
          created_at: string | null
          discount_applied: number | null
          final_price: number
          id: string
          original_price: number
          partner_reward_coins: number | null
          product_name: string
        }
        ComputedFields: never
        Insert: {
          applied_partner_code?: string | null
          buyer_id?: string | null
          created_at?: string | null
          discount_applied?: number | null
          final_price: number
          id?: string
          original_price: number
          partner_reward_coins?: number | null
          product_name: string
        }
        Update: {
          applied_partner_code?: string | null
          buyer_id?: string | null
          created_at?: string | null
          discount_applied?: number | null
          final_price?: number
          id?: string
          original_price?: number
          partner_reward_coins?: number | null
          product_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_purchases_applied_partner_code_fkey"
            columns: ["applied_partner_code"]
            isOneToOne: false
            referencedRelation: "partner_profiles"
            referencedColumns: ["partner_code"]
          },
        ]
      }
      performance_metrics: {
        Row: {
          cls: number | null
          connection_ms: number | null
          created_at: string | null
          dns_ms: number | null
          dom_load_ms: number | null
          fcp_ms: number | null
          id: string
          inp_ms: number | null
          lcp_ms: number | null
          page_load_ms: number | null
          resource_count: number | null
          route: string | null
          session_id: string | null
          site_id: string
          timestamp: string
          tls_ms: number | null
          transfer_size: number | null
          ttfb_ms: number | null
          url: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          cls?: number | null
          connection_ms?: number | null
          created_at?: string | null
          dns_ms?: number | null
          dom_load_ms?: number | null
          fcp_ms?: number | null
          id?: string
          inp_ms?: number | null
          lcp_ms?: number | null
          page_load_ms?: number | null
          resource_count?: number | null
          route?: string | null
          session_id?: string | null
          site_id: string
          timestamp?: string
          tls_ms?: number | null
          transfer_size?: number | null
          ttfb_ms?: number | null
          url?: string | null
          visitor_id?: string | null
        }
        Update: {
          cls?: number | null
          connection_ms?: number | null
          created_at?: string | null
          dns_ms?: number | null
          dom_load_ms?: number | null
          fcp_ms?: number | null
          id?: string
          inp_ms?: number | null
          lcp_ms?: number | null
          page_load_ms?: number | null
          resource_count?: number | null
          route?: string | null
          session_id?: string | null
          site_id?: string
          timestamp?: string
          tls_ms?: number | null
          transfer_size?: number | null
          ttfb_ms?: number | null
          url?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      private_secrets: {
        Row: {
          created_at: string | null
          id: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          bio: string | null
          certificates: Json | null
          chain_contract_address: string | null
          chain_tx_hash: string | null
          chain_wallet_address: string | null
          created_at: string
          experience_years: number | null
          full_name: string
          github_url: string | null
          hourly_rate: number | null
          id: string
          is_available_as_mentor: boolean | null
          leetcode_url: string | null
          linkedin_url: string | null
          mentor_approved: boolean
          phone: string | null
          skills: string[] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          certificates?: Json | null
          chain_contract_address?: string | null
          chain_tx_hash?: string | null
          chain_wallet_address?: string | null
          created_at?: string
          experience_years?: number | null
          full_name: string
          github_url?: string | null
          hourly_rate?: number | null
          id?: string
          is_available_as_mentor?: boolean | null
          leetcode_url?: string | null
          linkedin_url?: string | null
          mentor_approved?: boolean
          phone?: string | null
          skills?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bio?: string | null
          certificates?: Json | null
          chain_contract_address?: string | null
          chain_tx_hash?: string | null
          chain_wallet_address?: string | null
          created_at?: string
          experience_years?: number | null
          full_name?: string
          github_url?: string | null
          hourly_rate?: number | null
          id?: string
          is_available_as_mentor?: boolean | null
          leetcode_url?: string | null
          linkedin_url?: string | null
          mentor_approved?: boolean
          phone?: string | null
          skills?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      provenance_attestations: {
        Row: {
          actor_wallet: string | null
          block_number: number | null
          created_at: string
          explorer_url: string | null
          id: string
          proof_hash: string | null
          record_id: string
          role: string
          statement: string | null
          tx_hash: string | null
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          actor_wallet?: string | null
          block_number?: number | null
          created_at?: string
          explorer_url?: string | null
          id?: string
          proof_hash?: string | null
          record_id: string
          role?: string
          statement?: string | null
          tx_hash?: string | null
          user_id: string
          version: number
        }
        Update: {
          actor_wallet?: string | null
          block_number?: number | null
          created_at?: string
          explorer_url?: string | null
          id?: string
          proof_hash?: string | null
          record_id?: string
          role?: string
          statement?: string | null
          tx_hash?: string | null
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "provenance_attestations_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "provenance_records"
            referencedColumns: ["record_id"]
          },
        ]
      }
      provenance_events: {
        Row: {
          actor_wallet: string | null
          block_hash: string | null
          block_number: number | null
          created_at: string
          details: Json | null
          event_type: string
          explorer_url: string | null
          id: string
          record_id: string
          tx_hash: string | null
          user_id: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          actor_wallet?: string | null
          block_hash?: string | null
          block_number?: number | null
          created_at?: string
          details?: Json | null
          event_type: string
          explorer_url?: string | null
          id?: string
          record_id: string
          tx_hash?: string | null
          user_id?: string | null
          version?: number | null
        }
        Update: {
          actor_wallet?: string | null
          block_hash?: string | null
          block_number?: number | null
          created_at?: string
          details?: Json | null
          event_type?: string
          explorer_url?: string | null
          id?: string
          record_id?: string
          tx_hash?: string | null
          user_id?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "provenance_events_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "provenance_records"
            referencedColumns: ["record_id"]
          },
        ]
      }
      provenance_records: {
        Row: {
          chain_network: string
          contract_address: string | null
          created_at: string
          current_version: number
          document_id: string | null
          id: string
          issuer_wallet: string | null
          record_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chain_network?: string
          contract_address?: string | null
          created_at?: string
          current_version?: number
          document_id?: string | null
          id?: string
          issuer_wallet?: string | null
          record_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          chain_network?: string
          contract_address?: string | null
          created_at?: string
          current_version?: number
          document_id?: string | null
          id?: string
          issuer_wallet?: string | null
          record_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provenance_versions: {
        Row: {
          actor_wallet: string | null
          block_hash: string | null
          block_number: number | null
          chain_network: string
          chain_timestamp: string | null
          content_hash: string | null
          contract_address: string | null
          created_at: string
          event_type: string
          explorer_url: string | null
          file_hash: string | null
          id: string
          issuer_wallet: string | null
          merkle_root: string | null
          metadata_uri: string | null
          previous_version: number | null
          record_id: string
          semantic_hash: string | null
          state: string
          tx_hash: string | null
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          actor_wallet?: string | null
          block_hash?: string | null
          block_number?: number | null
          chain_network?: string
          chain_timestamp?: string | null
          content_hash?: string | null
          contract_address?: string | null
          created_at?: string
          event_type?: string
          explorer_url?: string | null
          file_hash?: string | null
          id?: string
          issuer_wallet?: string | null
          merkle_root?: string | null
          metadata_uri?: string | null
          previous_version?: number | null
          record_id: string
          semantic_hash?: string | null
          state?: string
          tx_hash?: string | null
          updated_at?: string
          user_id: string
          version: number
        }
        Update: {
          actor_wallet?: string | null
          block_hash?: string | null
          block_number?: number | null
          chain_network?: string
          chain_timestamp?: string | null
          content_hash?: string | null
          contract_address?: string | null
          created_at?: string
          event_type?: string
          explorer_url?: string | null
          file_hash?: string | null
          id?: string
          issuer_wallet?: string | null
          merkle_root?: string | null
          metadata_uri?: string | null
          previous_version?: number | null
          record_id?: string
          semantic_hash?: string | null
          state?: string
          tx_hash?: string | null
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "provenance_versions_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "provenance_records"
            referencedColumns: ["record_id"]
          },
        ]
      }
      purchases: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          price: number
          purchased_at: string
          service_name: string
          service_type: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          price: number
          purchased_at?: string
          service_name: string
          service_type: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          price?: number
          purchased_at?: string
          service_name?: string
          service_type?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      security_reports: {
        Row: {
          created_at: string
          id: string
          report_data: Json | null
          report_status: string
          report_url: string | null
          risk_level: string
          scan_type: string
          scanned_at: string
          scanner_name: string | null
          scanner_phone: string | null
          user_id: string
          vulnerabilities_found: number
          website_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          report_data?: Json | null
          report_status?: string
          report_url?: string | null
          risk_level?: string
          scan_type?: string
          scanned_at?: string
          scanner_name?: string | null
          scanner_phone?: string | null
          user_id: string
          vulnerabilities_found?: number
          website_url: string
        }
        Update: {
          created_at?: string
          id?: string
          report_data?: Json | null
          report_status?: string
          report_url?: string | null
          risk_level?: string
          scan_type?: string
          scanned_at?: string
          scanner_name?: string | null
          scanner_phone?: string | null
          user_id?: string
          vulnerabilities_found?: number
          website_url?: string
        }
        Relationships: []
      }
      session_reviews: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          mentor_id: string
          rating: number
          review_text: string | null
          reviewer_id: string
          session_completed: boolean
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          mentor_id: string
          rating: number
          review_text?: string | null
          reviewer_id: string
          session_completed?: boolean
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          mentor_id?: string
          rating?: number
          review_text?: string | null
          reviewer_id?: string
          session_completed?: boolean
        }
        Relationships: []
      }
      sessions: {
        Row: {
          browser: string | null
          browser_version: string | null
          country_code: string | null
          created_at: string | null
          device_type: string | null
          duration_ms: number | null
          ended_at: string | null
          entry_page: string | null
          event_count: number | null
          exit_page: string | null
          id: string
          is_bounce: boolean | null
          language: string | null
          last_activity: string
          os: string | null
          os_version: string | null
          page_count: number | null
          referrer: string | null
          referrer_domain: string | null
          screen_height: number | null
          screen_width: number | null
          site_id: string
          started_at: string
          timezone: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          browser_version?: string | null
          country_code?: string | null
          created_at?: string | null
          device_type?: string | null
          duration_ms?: number | null
          ended_at?: string | null
          entry_page?: string | null
          event_count?: number | null
          exit_page?: string | null
          id?: string
          is_bounce?: boolean | null
          language?: string | null
          last_activity?: string
          os?: string | null
          os_version?: string | null
          page_count?: number | null
          referrer?: string | null
          referrer_domain?: string | null
          screen_height?: number | null
          screen_width?: number | null
          site_id: string
          started_at?: string
          timezone?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitor_id: string
        }
        Update: {
          browser?: string | null
          browser_version?: string | null
          country_code?: string | null
          created_at?: string | null
          device_type?: string | null
          duration_ms?: number | null
          ended_at?: string | null
          entry_page?: string | null
          event_count?: number | null
          exit_page?: string | null
          id?: string
          is_bounce?: boolean | null
          language?: string | null
          last_activity?: string
          os?: string | null
          os_version?: string | null
          page_count?: number | null
          referrer?: string | null
          referrer_domain?: string | null
          screen_height?: number | null
          screen_width?: number | null
          site_id?: string
          started_at?: string
          timezone?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      sites: {
        Row: {
          created_at: string | null
          domain: string
          id: string
          last_event_at: string | null
          last_heartbeat: string | null
          name: string
          organization_id: string
          project_id: string
          retention_days: number | null
          sdk_detected: boolean | null
          settings: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          domain: string
          id?: string
          last_event_at?: string | null
          last_heartbeat?: string | null
          name: string
          organization_id: string
          project_id: string
          retention_days?: number | null
          sdk_detected?: boolean | null
          settings?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          domain?: string
          id?: string
          last_event_at?: string | null
          last_heartbeat?: string | null
          name?: string
          organization_id?: string
          project_id?: string
          retention_days?: number | null
          sdk_detected?: boolean | null
          settings?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sites_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      transcripts: {
        Row: {
          created_at: string
          embedding: string | null
          end_time: string | null
          id: string
          meeting_id: string
          speaker: string | null
          start_time: string | null
          text_content: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          embedding?: string | null
          end_time?: string | null
          id?: string
          meeting_id: string
          speaker?: string | null
          start_time?: string | null
          text_content: string
        }
        Update: {
          created_at?: string
          embedding?: string | null
          end_time?: string | null
          id?: string
          meeting_id?: string
          speaker?: string | null
          start_time?: string | null
          text_content?: string
        }
        Relationships: [
          {
            foreignKeyName: "transcripts_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      trigger_error_log: {
        Row: {
          created_at: string | null
          error_message: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          error_message?: string | null
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
        }
        Relationships: []
      }
      trust_api_keys: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          org_id: string
          revoked_at: string | null
          scopes: string[]
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          org_id: string
          revoked_at?: string | null
          scopes?: string[]
          status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          org_id?: string
          revoked_at?: string | null
          scopes?: string[]
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "trust_api_keys_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "trust_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      trust_issuer_keys: {
        Row: {
          created_at: string
          ecdsa_address: string
          encrypted_ecdsa_privkey: string
          encrypted_ml_dsa_65_privkey: string
          expires_at: string | null
          id: string
          key_id_hash: string
          key_id_label: string
          key_version: number
          ml_dsa_65_public_key_b64: string
          org_id: string
          pqc_public_key_hash: string
          revoked_at: string | null
          revoked_by: string | null
          role_mask: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ecdsa_address: string
          encrypted_ecdsa_privkey: string
          encrypted_ml_dsa_65_privkey: string
          expires_at?: string | null
          id?: string
          key_id_hash: string
          key_id_label: string
          key_version?: number
          ml_dsa_65_public_key_b64: string
          org_id: string
          pqc_public_key_hash: string
          revoked_at?: string | null
          revoked_by?: string | null
          role_mask?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ecdsa_address?: string
          encrypted_ecdsa_privkey?: string
          encrypted_ml_dsa_65_privkey?: string
          expires_at?: string | null
          id?: string
          key_id_hash?: string
          key_id_label?: string
          key_version?: number
          ml_dsa_65_public_key_b64?: string
          org_id?: string
          pqc_public_key_hash?: string
          revoked_at?: string | null
          revoked_by?: string | null
          role_mask?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trust_issuer_keys_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "trust_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      trust_org_members: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          org_id: string
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          org_id: string
          role: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          org_id?: string
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trust_org_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "trust_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      trust_organizations: {
        Row: {
          api_key_hash: string
          api_key_prefix: string
          approved_at: string | null
          approved_by: string | null
          contact_email: string | null
          created_at: string
          domain: string | null
          id: string
          onchain_explorer_url: string | null
          onchain_profile_block: number | null
          onchain_profile_tx: string | null
          org_name: string
          org_type: string
          price_per_document: number
          pricing_tier: string
          registration_number: string | null
          relayer_address: string | null
          require_approval: boolean
          status: string
          suspended_reason: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          api_key_hash: string
          api_key_prefix: string
          approved_at?: string | null
          approved_by?: string | null
          contact_email?: string | null
          created_at?: string
          domain?: string | null
          id?: string
          onchain_explorer_url?: string | null
          onchain_profile_block?: number | null
          onchain_profile_tx?: string | null
          org_name: string
          org_type?: string
          price_per_document?: number
          pricing_tier?: string
          registration_number?: string | null
          relayer_address?: string | null
          require_approval?: boolean
          status?: string
          suspended_reason?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          api_key_hash?: string
          api_key_prefix?: string
          approved_at?: string | null
          approved_by?: string | null
          contact_email?: string | null
          created_at?: string
          domain?: string | null
          id?: string
          onchain_explorer_url?: string | null
          onchain_profile_block?: number | null
          onchain_profile_tx?: string | null
          org_name?: string
          org_type?: string
          price_per_document?: number
          pricing_tier?: string
          registration_number?: string | null
          relayer_address?: string | null
          require_approval?: boolean
          status?: string
          suspended_reason?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trust_verification_steps: {
        Row: {
          created_at: string
          document_id: string
          id: string
          notes: string | null
          org_id: string | null
          status: string
          step_name: string
          step_order: number
          tx_hash: string | null
          updated_at: string
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id: string
          id?: string
          notes?: string | null
          org_id?: string | null
          status?: string
          step_name: string
          step_order?: number
          tx_hash?: string | null
          updated_at?: string
          verified_by?: string
        }
        Update: {
          created_at?: string
          document_id?: string
          id?: string
          notes?: string | null
          org_id?: string | null
          status?: string
          step_name?: string
          step_order?: number
          tx_hash?: string | null
          updated_at?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "trust_verification_steps_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "verified_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trust_verification_steps_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "trust_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_titles: {
        Row: {
          claimed_at: string
          cost: number
          id: string
          multiplier: number
          title_emoji: string
          title_key: string
          title_name: string
          user_display_name: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          cost: number
          id?: string
          multiplier?: number
          title_emoji: string
          title_key: string
          title_name: string
          user_display_name?: string | null
          user_id: string
        }
        Update: {
          claimed_at?: string
          cost?: number
          id?: string
          multiplier?: number
          title_emoji?: string
          title_key?: string
          title_name?: string
          user_display_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          created_at: string | null
          email: string
          id: string
          name: string
          password_hash: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          name: string
          password_hash: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          password_hash?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      verification_logs: {
        Row: {
          content_hash: string
          content_hash_match: boolean
          created_at: string
          document_name: string
          extracted_data: Json | null
          file_hash: string
          file_hash_match: boolean
          id: string
          matched_document_id: string | null
          score_breakdown: Json | null
          status: string
          user_id: string
          verification_score: number | null
        }
        ComputedFields: never
        Insert: {
          content_hash: string
          content_hash_match?: boolean
          created_at?: string
          document_name: string
          extracted_data?: Json | null
          file_hash: string
          file_hash_match?: boolean
          id?: string
          matched_document_id?: string | null
          score_breakdown?: Json | null
          status?: string
          user_id: string
          verification_score?: number | null
        }
        Update: {
          content_hash?: string
          content_hash_match?: boolean
          created_at?: string
          document_name?: string
          extracted_data?: Json | null
          file_hash?: string
          file_hash_match?: boolean
          id?: string
          matched_document_id?: string | null
          score_breakdown?: Json | null
          status?: string
          user_id?: string
          verification_score?: number | null
        }
        Relationships: []
      }
      verified_documents: {
        Row: {
          ai_validation: Json | null
          anchor_cost_coins: number | null
          anchor_error: string | null
          anchor_status: string
          anchored_at: string | null
          approver_key_id: string | null
          approver_user_id: string | null
          blockchain_tx: string | null
          chain_block_hash: string | null
          chain_block_number: number | null
          chain_contract_address: string | null
          chain_explorer_url: string | null
          chain_issuer_address: string | null
          chain_network: string | null
          chain_tx_hash: string | null
          chunk_hashes: Json | null
          content_hash: string
          created_at: string
          critical_fields: Json | null
          document_name: string
          document_state: string
          document_type: string | null
          extracted_data: Json | null
          file_hash: string
          id: string
          ipfs_cid: string | null
          ipfs_url: string | null
          is_public: boolean
          issuer_ecdsa_address: string | null
          issuer_key_id: string | null
          issuer_name: string | null
          issuer_signature: string | null
          issuer_user_id: string | null
          knowledge_graph: Json | null
          last_updated: string | null
          merkle_root: string | null
          normalized_text: string | null
          org_id: string | null
          pqc_algorithm: string | null
          pqc_signature_b64: string | null
          pqc_signature_hash: string | null
          previous_document_id: string | null
          revoke_reason: string | null
          revoked_at: string | null
          score_breakdown: Json | null
          status: string
          storage_path: string
          superseded_by_document_id: string | null
          tracking_id: string | null
          updated_at: string
          user_id: string
          verification_score: number | null
          verified_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          ai_validation?: Json | null
          anchor_cost_coins?: number | null
          anchor_error?: string | null
          anchor_status?: string
          anchored_at?: string | null
          approver_key_id?: string | null
          approver_user_id?: string | null
          blockchain_tx?: string | null
          chain_block_hash?: string | null
          chain_block_number?: number | null
          chain_contract_address?: string | null
          chain_explorer_url?: string | null
          chain_issuer_address?: string | null
          chain_network?: string | null
          chain_tx_hash?: string | null
          chunk_hashes?: Json | null
          content_hash: string
          created_at?: string
          critical_fields?: Json | null
          document_name: string
          document_state?: string
          document_type?: string | null
          extracted_data?: Json | null
          file_hash: string
          id?: string
          ipfs_cid?: string | null
          ipfs_url?: string | null
          is_public?: boolean
          issuer_ecdsa_address?: string | null
          issuer_key_id?: string | null
          issuer_name?: string | null
          issuer_signature?: string | null
          issuer_user_id?: string | null
          knowledge_graph?: Json | null
          last_updated?: string | null
          merkle_root?: string | null
          normalized_text?: string | null
          org_id?: string | null
          pqc_algorithm?: string | null
          pqc_signature_b64?: string | null
          pqc_signature_hash?: string | null
          previous_document_id?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          score_breakdown?: Json | null
          status?: string
          storage_path: string
          superseded_by_document_id?: string | null
          tracking_id?: string | null
          updated_at?: string
          user_id: string
          verification_score?: number | null
          verified_by?: string | null
          version?: number
        }
        Update: {
          ai_validation?: Json | null
          anchor_cost_coins?: number | null
          anchor_error?: string | null
          anchor_status?: string
          anchored_at?: string | null
          approver_key_id?: string | null
          approver_user_id?: string | null
          blockchain_tx?: string | null
          chain_block_hash?: string | null
          chain_block_number?: number | null
          chain_contract_address?: string | null
          chain_explorer_url?: string | null
          chain_issuer_address?: string | null
          chain_network?: string | null
          chain_tx_hash?: string | null
          chunk_hashes?: Json | null
          content_hash?: string
          created_at?: string
          critical_fields?: Json | null
          document_name?: string
          document_state?: string
          document_type?: string | null
          extracted_data?: Json | null
          file_hash?: string
          id?: string
          ipfs_cid?: string | null
          ipfs_url?: string | null
          is_public?: boolean
          issuer_ecdsa_address?: string | null
          issuer_key_id?: string | null
          issuer_name?: string | null
          issuer_signature?: string | null
          issuer_user_id?: string | null
          knowledge_graph?: Json | null
          last_updated?: string | null
          merkle_root?: string | null
          normalized_text?: string | null
          org_id?: string | null
          pqc_algorithm?: string | null
          pqc_signature_b64?: string | null
          pqc_signature_hash?: string | null
          previous_document_id?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          score_breakdown?: Json | null
          status?: string
          storage_path?: string
          superseded_by_document_id?: string | null
          tracking_id?: string | null
          updated_at?: string
          user_id?: string
          verification_score?: number | null
          verified_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "verified_documents_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "trust_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verified_documents_previous_document_id_fkey"
            columns: ["previous_document_id"]
            isOneToOne: false
            referencedRelation: "verified_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verified_documents_superseded_by_document_id_fkey"
            columns: ["superseded_by_document_id"]
            isOneToOne: false
            referencedRelation: "verified_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_requests: {
        Row: {
          admin_notes: string | null
          amount: number
          bank_details: Json | null
          created_at: string
          id: string
          processed_at: string | null
          processed_by: string | null
          status: Database["public"]["Enums"]["withdrawal_status"]
          updated_at: string
          upi_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount: number
          bank_details?: Json | null
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: Database["public"]["Enums"]["withdrawal_status"]
          updated_at?: string
          upi_id?: string | null
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          bank_details?: Json | null
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: Database["public"]["Enums"]["withdrawal_status"]
          updated_at?: string
          upi_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      forensic_report_summaries: {
        Row: {
          completed_at: string | null
          created_at: string | null
          duration_seconds: number | null
          error_message: string | null
          explanation_summary: string | null
          file_name: string | null
          file_size: number | null
          file_type: string | null
          flags: Json | null
          id: string | null
          mode: string | null
          risk_level: string | null
          risk_score: number | null
          status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          duration_seconds?: never
          error_message?: string | null
          explanation_summary?: string | null
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          flags?: Json | null
          id?: string | null
          mode?: string | null
          risk_level?: string | null
          risk_score?: number | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          duration_seconds?: never
          error_message?: string | null
          explanation_summary?: string | null
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          flags?: Json | null
          id?: string | null
          mode?: string | null
          risk_level?: string | null
          risk_score?: number | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      bytea_to_text: { Args: { data: string }; Returns: string }
      claim_user_title: {
        Args: {
          p_cost: number
          p_display_name: string
          p_title_emoji: string
          p_title_key: string
          p_title_name: string
          p_user_id: string
        }
        Returns: undefined
      }
      deduct_meeting_coins: {
        Args: {
          p_amount: number
          p_description: string
          p_type: string
          p_user_id: string
        }
        Returns: undefined
      }
      get_active_build_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_document_price_coins: {
        Args: { p_org_id?: string; p_user_id: string }
        Returns: number
      }
      get_queue_position: { Args: { p_queue_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      http: {
        Args: { request: Database["public"]["CompositeTypes"]["http_request"] }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
        SetofOptions: {
          from: "http_request"
          to: "http_response"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      http_delete:
        | {
            Args: { uri: string }
            Returns: Database["public"]["CompositeTypes"]["http_response"]
            SetofOptions: {
              from: "*"
              to: "http_response"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: { content: string; content_type: string; uri: string }
            Returns: Database["public"]["CompositeTypes"]["http_response"]
            SetofOptions: {
              from: "*"
              to: "http_response"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      http_get:
        | {
            Args: { uri: string }
            Returns: Database["public"]["CompositeTypes"]["http_response"]
            SetofOptions: {
              from: "*"
              to: "http_response"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: { data: Json; uri: string }
            Returns: Database["public"]["CompositeTypes"]["http_response"]
            SetofOptions: {
              from: "*"
              to: "http_response"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      http_head: {
        Args: { uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
        SetofOptions: {
          from: "*"
          to: "http_response"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      http_header: {
        Args: { field: string; value: string }
        Returns: Database["public"]["CompositeTypes"]["http_header"]
        SetofOptions: {
          from: "*"
          to: "http_header"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      http_list_curlopt: {
        Args: Record<PropertyKey, never>
        Returns: {
          curlopt: string
          value: string
        }[]
      }
      http_patch: {
        Args: { content: string; content_type: string; uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
        SetofOptions: {
          from: "*"
          to: "http_response"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      http_post:
        | {
            Args: { content: string; content_type: string; uri: string }
            Returns: Database["public"]["CompositeTypes"]["http_response"]
            SetofOptions: {
              from: "*"
              to: "http_response"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: { data: Json; uri: string }
            Returns: Database["public"]["CompositeTypes"]["http_response"]
            SetofOptions: {
              from: "*"
              to: "http_response"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      http_put: {
        Args: { content: string; content_type: string; uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
        SetofOptions: {
          from: "*"
          to: "http_response"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      http_reset_curlopt: { Args: Record<PropertyKey, never>; Returns: boolean }
      http_set_curlopt: {
        Args: { curlopt: string; value: string }
        Returns: boolean
      }
      match_documents: {
        Args: {
          match_count: number
          match_threshold: number
          p_meeting_id: string
          query_embedding: string
        }
        Returns: {
          extracted_text: string
          file_name: string
          file_type: string
          id: string
          meeting_id: string
          similarity: number
        }[]
      }
      match_transcripts: {
        Args: {
          match_count: number
          match_threshold: number
          p_meeting_id: string
          query_embedding: string
        }
        Returns: {
          end_time: string
          id: string
          meeting_id: string
          similarity: number
          speaker: string
          start_time: string
          text_content: string
        }[]
      }
      spend_user_coins: {
        Args: { p_amount: number; p_description?: string; p_user_id: string }
        Returns: undefined
      }
      submit_organization_registration: {
        Args: {
          p_api_key_hash?: string
          p_api_key_prefix?: string
          p_contact_email?: string
          p_domain?: string
          p_org_name: string
          p_org_type?: string
          p_pricing_tier?: string
          p_registration_number?: string
        }
        Returns: string
      }
      text_to_bytea: { Args: { data: string }; Returns: string }
      trigger_security_scan: { Args: { scan_url: string }; Returns: undefined }
      try_start_build: { Args: { p_queue_id: string }; Returns: boolean }
      update_coin_balance: {
        Args: {
          p_amount: number
          p_description?: string
          p_razorpay_order_id?: string
          p_razorpay_payment_id?: string
          p_reference_id?: string
          p_type: Database["public"]["Enums"]["transaction_type"]
          p_user_id: string
        }
        Returns: undefined
      }
      update_coin_balance_legacy: {
        Args: {
          p_amount: number
          p_description: string
          p_type: string
          p_user_id: string
        }
        Returns: undefined
      }
      urlencode:
        | { Args: { data: Json }; Returns: string }
        | {
            Args: { string: string }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.urlencode(string => bytea), public.urlencode(string => varchar). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
        | {
            Args: { string: string }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.urlencode(string => bytea), public.urlencode(string => varchar). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      build_status: "pending" | "building" | "completed" | "failed"
      learning_request_status:
        | "open"
        | "in_progress"
        | "completed"
        | "cancelled"
      learning_request_type: "learn" | "consulting" | "project_help"
      transaction_type: "purchase" | "spend" | "earn" | "withdrawal" | "refund"
      withdrawal_status: "pending" | "approved" | "rejected" | "completed"
    }
    CompositeTypes: {
      http_header: {
        field: string | null
        value: string | null
      }
      http_request: {
        method: unknown
        uri: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content_type: string | null
        content: string | null
      }
      http_response: {
        status: number | null
        content_type: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content: string | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      build_status: ["pending", "building", "completed", "failed"],
      learning_request_status: [
        "open",
        "in_progress",
        "completed",
        "cancelled",
      ],
      learning_request_type: ["learn", "consulting", "project_help"],
      transaction_type: ["purchase", "spend", "earn", "withdrawal", "refund"],
      withdrawal_status: ["pending", "approved", "rejected", "completed"],
    },
  },
} as const
