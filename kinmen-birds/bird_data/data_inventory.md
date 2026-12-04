# bird_data 資料清單

產生時間：2026-11-26 18:09　資料夾：`C:\Users\dongh\Desktop\kinmen-bird\bird_data`


## baseline_oof_predictions.csv

- 格式：CSV（UTF-8 BOM）
- 內容：7,852 列 × 10 欄
- 大小：521 KB
- 路徑：`bird_data/baseline_oof_predictions.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 7852 | 7852 |
| label_id | int64 | 7852 | 34 |
| group_id | str | 7852 | 3887 |
| fold | int64 | 7852 | 7 |
| pred_full | int64 | 7852 | 34 |
| conf_full | float64 | 7852 | 3654 |
| pred_crop | int64 | 7852 | 34 |
| conf_crop | float64 | 7852 | 2458 |
| pred_full448 | int64 | 7852 | 34 |
| conf_full448 | float64 | 7852 | 2762 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | label_id | group_id | fold | pred_full | conf_full | pred_crop | conf_crop | pred_full448 | conf_full448 |
|---|---|---|---|---|---|---|---|---|---|
| 14487585 | 13 | u807946_2015-06-16_s13 | 3 | 13 | 0.8444 | 13 | 0.9954 | 13 | 0.9574 |
| 14487959 | 17 | u807946_2017-07-08_s17 | 0 | 17 | 0.9998 | 17 | 0.9992 | 17 | 0.9997 |
| 14487962 | 33 | u807946_2017-07-08_s33 | 5 | 33 | 0.9928 | 33 | 0.9897 | 33 | 0.9973 |
| 480987417 | 27 | u8582822_2024-12-27_s27 | 0 | 26 | 0.4596 | 10 | 0.332 | 4 | 0.3883 |
| 727762315 | 25 | u10182167_2026-09-03_s25 | 1 | 29 | 0.4766 | 29 | 0.3494 | 25 | 0.2217 |


## baseline_per_species.csv

- 格式：CSV（UTF-8 BOM）
- 內容：34 列 × 9 欄
- 大小：2 KB
- 路徑：`bird_data/baseline_per_species.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| label_id | int64 | 34 | 34 |
| 物種 | str | 34 | 34 |
| n | int64 | 34 | 29 |
| F1_full | float64 | 34 | 32 |
| F1_crop | float64 | 34 | 30 |
| F1_full448 | float64 | 34 | 32 |
| 差異_crop−full | float64 | 34 | 31 |
| 差異_full448−full | float64 | 34 | 27 |
| 差異_crop−full448 | float64 | 34 | 31 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| label_id | 物種 | n | F1_full | F1_crop | F1_full448 | 差異_crop−full | 差異_full448−full | 差異_crop−full448 |
|---|---|---|---|---|---|---|---|---|
| 30 | 紅鳩 | 160 | 0.639 | 0.795 | 0.826 | 0.156 | 0.187 | -0.031 |
| 22 | 麻雀 | 125 | 0.711 | 0.855 | 0.857 | 0.144 | 0.146 | -0.002 |
| 7 | 斑翡翠 | 183 | 0.699 | 0.856 | 0.882 | 0.157 | 0.183 | -0.026 |
| 4 | 蒼鷺 | 151 | 0.737 | 0.871 | 0.868 | 0.134 | 0.131 | 0.003 |
| 19 | 白鶺鴒 | 179 | 0.811 | 0.972 | 0.942 | 0.161 | 0.131 | 0.03 |


## baseline_results.csv

- 格式：CSV（UTF-8 BOM）
- 內容：6 列 × 8 欄
- 大小：1 KB
- 路徑：`bird_data/baseline_results.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| 輸入 | str | 6 | 3 |
| 評估 | str | 6 | 2 |
| C | float64 | 6 | 1 |
| n | int64 | 6 | 2 |
| accuracy | float64 | 6 | 6 |
| top3 | float64 | 6 | 6 |
| macro_f1 | float64 | 6 | 6 |
| macro_f1_95CI | str | 6 | 6 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| 輸入 | 評估 | C | n | accuracy | top3 | macro_f1 | macro_f1_95CI |
|---|---|---|---|---|---|---|---|
| full | 固定切分 test | 0.01 | 1122 | 0.8092691622103387 | 0.9073083778966132 | 0.8014323233273704 | [0.757, 0.832] |
| crop | 固定切分 test | 0.01 | 1122 | 0.9197860962566844 | 0.962566844919786 | 0.9087305650612616 | [0.880, 0.931] |
| full448 | 固定切分 test | 0.01 | 1122 | 0.9135472370766488 | 0.964349376114082 | 0.9079784144418516 | [0.882, 0.930] |
| full448 | 7 折交叉驗證 | 0.01 | 7852 | 0.911360163015792 | 0.967014773306164 | 0.9050069274382831 | [0.896, 0.913] |
| crop | 7 折交叉驗證 | 0.01 | 7852 | 0.9211665817626082 | 0.966760061130922 | 0.9146538529518156 | [0.905, 0.923] |


## baseline_top_confusions.csv

- 格式：CSV（UTF-8 BOM）
- 內容：60 列 × 4 欄
- 大小：2 KB
- 路徑：`bird_data/baseline_top_confusions.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| 真實物種 | str | 60 | 29 |
| 被預測成 | str | 60 | 30 |
| 張數 | int64 | 60 | 10 |
| 占該物種比例 | float64 | 60 | 46 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| 真實物種 | 被預測成 | 張數 | 占該物種比例 |
|---|---|---|---|
| 珠頸斑鳩 | 紅鳩 | 14 | 0.0921052631578947 |
| 紅鳩 | 珠頸斑鳩 | 12 | 0.075 |
| 黑鳶 | 魚鷹 | 10 | 0.050251256281407 |
| 戴勝 | 褐翅鴉鵑 | 4 | 0.0067226890756302 |
| 鸕鷀 | 玉頸鴉 | 4 | 0.017094017094017 |


## bird_detections_raw.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,307 列 × 4 欄
- 大小：992 KB
- 路徑：`bird_data/bird_detections_raw.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 8307 | 8307 |
| img_w | int64 | 8307 | 306 |
| img_h | int64 | 8307 | 415 |
| boxes | str | 8307 | 7855 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | img_w | img_h | boxes |
|---|---|---|---|
| 14487585 | 1024 | 678 | [[0.4736, 0.4358, 0.5537, 0.6438, 0.927]] |
| 14487959 | 1024 | 683 | [[0.21, 0.3001, 0.4722, 0.8082, 0.905]] |
| 14487962 | 1024 | 683 | [[0.3049, 0.459, 0.7148, 0.9934, 0.934]] |
| 212001182 | 1024 | 818 | [[0.3616, 0.5746, 0.4514, 0.7433, 0.9], [0.4248, 0.0715, 0.5… |
| 247501876 | 1024 | 768 | [[0.3269, 0.4453, 0.7354, 0.737, 0.899], [0.978, 0.0016, 0.9… |


## bird_lr_crop.pkl

- 格式：joblib .pkl
- 內容：Pipeline，類別數 34，步驟：standardscaler → logisticregression
- 大小：242 KB
- 路徑：`bird_data/bird_lr_crop.pkl`


## bird_lr_full.pkl

- 格式：joblib .pkl
- 內容：Pipeline，類別數 34，步驟：standardscaler → logisticregression
- 大小：242 KB
- 路徑：`bird_data/bird_lr_full.pkl`


## bird_lr_full448.pkl

- 格式：joblib .pkl
- 內容：Pipeline，類別數 34，步驟：standardscaler → logisticregression
- 大小：242 KB
- 路徑：`bird_data/bird_lr_full448.pkl`


## crop_summary_by_species.csv

- 格式：CSV（UTF-8 BOM）
- 內容：34 列 × 5 欄
- 大小：1 KB
- 路徑：`bird_data/crop_summary_by_species.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| common_name_zh | str | 34 | 34 |
| n | int64 | 34 | 34 |
| before | float64 | 34 | 28 |
| after | float64 | 34 | 32 |
| pct_full | float64 | 34 | 32 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| common_name_zh | n | before | after | pct_full |
|---|---|---|---|---|
| 鸕鷀 | 254 | 0.01 | 0.047 | 0.047 |
| 蠣鴴 | 212 | 0.012 | 0.052 | 0.066 |
| 小鸊鷉 | 141 | 0.018 | 0.146 | 0.064 |
| 魚鷹 | 229 | 0.021 | 0.261 | 0.052 |
| 白斑紫嘯鶇 | 148 | 0.089 | 0.51 | 0.027 |


## detection_by_species.csv

- 格式：CSV（UTF-8 BOM）
- 內容：34 列 × 6 欄
- 大小：1 KB
- 路徑：`bird_data/detection_by_species.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| common_name_zh | str | 34 | 34 |
| n | int64 | 34 | 34 |
| miss_rate | float64 | 34 | 31 |
| area_median | float64 | 34 | 28 |
| small_rate | float64 | 34 | 33 |
| birds_mean | float64 | 34 | 34 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| common_name_zh | n | miss_rate | area_median | small_rate | birds_mean |
|---|---|---|---|---|---|
| 鸕鷀 | 254 | 0.047 | 0.01 | 0.752 | 6.681 |
| 蠣鴴 | 212 | 0.066 | 0.012 | 0.753 | 6.533 |
| 小鸊鷉 | 141 | 0.071 | 0.018 | 0.748 | 1.482 |
| 魚鷹 | 229 | 0.057 | 0.021 | 0.704 | 1.288 |
| 白斑紫嘯鶇 | 148 | 0.027 | 0.089 | 0.257 | 1.02 |


## emb_crop.npy

- 格式：NumPy .npy
- 內容：形狀 (7852, 1536)，型別 float32
- 大小：47112 KB
- 路徑：`bird_data/emb_crop.npy`


## emb_full.npy

- 格式：NumPy .npy
- 內容：形狀 (7852, 1536)，型別 float32
- 大小：47112 KB
- 路徑：`bird_data/emb_full.npy`


## emb_full448.npy

- 格式：NumPy .npy
- 內容：形狀 (7852, 1536)，型別 float32
- 大小：47112 KB
- 路徑：`bird_data/emb_full448.npy`


## emb_index.csv

- 格式：CSV（UTF-8 BOM）
- 內容：7,852 列 × 1 欄
- 大小：83 KB
- 路徑：`bird_data/emb_index.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 7852 | 7852 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id |
|---|
| 14487585 |
| 14487959 |
| 14487962 |
| 480987417 |
| 727762315 |


## error_by_bird_size.csv

- 格式：CSV（UTF-8 BOM）
- 內容：7 列 × 8 欄
- 大小：0 KB
- 路徑：`bird_data/error_by_bird_size.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| size_bin | str | 7 | 7 |
| n | int64 | 7 | 7 |
| acc_full | float64 | 7 | 7 |
| acc_crop | float64 | 7 | 7 |
| acc_full448 | float64 | 7 | 6 |
| 差異_crop−full | float64 | 7 | 7 |
| 差異_full448−full | float64 | 7 | 7 |
| 差異_crop−full448 | float64 | 7 | 7 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| size_bin | n | acc_full | acc_crop | acc_full448 | 差異_crop−full | 差異_full448−full | 差異_crop−full448 |
|---|---|---|---|---|---|---|---|
| <1% | 1501 | 0.564 | 0.859 | 0.767 | 0.295 | 0.203 | 0.092 |
| 1–2% | 1006 | 0.744 | 0.945 | 0.918 | 0.201 | 0.174 | 0.027 |
| 2–5% | 1729 | 0.887 | 0.975 | 0.972 | 0.088 | 0.085 | 0.003 |
| >25% | 456 | 0.963 | 0.969 | 0.978 | 0.006 | 0.015 | -0.009 |
| 未偵測到 | 519 | 0.555 | 0.559 | 0.717 | 0.004 | 0.162 | -0.158 |


## error_by_crop_mode.csv

- 格式：CSV（UTF-8 BOM）
- 內容：4 列 × 8 欄
- 大小：0 KB
- 路徑：`bird_data/error_by_crop_mode.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| crop_mode | str | 4 | 4 |
| n | int64 | 4 | 4 |
| acc_full | float64 | 4 | 4 |
| acc_crop | float64 | 4 | 4 |
| acc_full448 | float64 | 4 | 4 |
| 差異_crop−full | float64 | 4 | 4 |
| 差異_full448−full | float64 | 4 | 4 |
| 差異_crop−full448 | float64 | 4 | 3 |


範例列（前 3 列＋隨機列，共 4 列，過長的字串已截斷）：

| crop_mode | n | acc_full | acc_crop | acc_full448 | 差異_crop−full | 差異_full448−full | 差異_crop−full448 |
|---|---|---|---|---|---|---|---|
| anchor | 6503 | 0.831 | 0.952 | 0.925 | 0.121 | 0.094 | 0.027 |
| anchor+ext | 830 | 0.814 | 0.902 | 0.923 | 0.088 | 0.109 | -0.021 |
| full | 472 | 0.532 | 0.53 | 0.701 | -0.002 | 0.169 | -0.171 |
| lowconf_large | 47 | 0.787 | 0.851 | 0.872 | 0.064 | 0.085 | -0.021 |


## hybrid_diffs.csv

- 格式：CSV（UTF-8 BOM）
- 內容：5 列 × 5 欄
- 大小：0 KB
- 路徑：`bird_data/hybrid_diffs.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| 比較 | str | 5 | 5 |
| 差異 | float64 | 5 | 5 |
| ci_lo | float64 | 5 | 5 |
| ci_hi | float64 | 5 | 5 |
| bootstrap中差異小於等於0的比例 | float64 | 5 | 2 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| 比較 | 差異 | ci_lo | ci_hi | bootstrap中差異小於等於0的比例 |
|---|---|---|---|---|
| crop - full | 0.1118468451261875 | 0.1016178127028148 | 0.1227043059383729 | 0.0 |
| full448 - full | 0.1021999196126551 | 0.0930985528638129 | 0.1117151147864265 | 0.0 |
| crop - full448 | 0.0096469255135324 | 0.0017488911362543 | 0.0177123688221099 | 0.01 |
| hybrid - full448 | 0.0224576648605736 | 0.0158963875336029 | 0.0290417493187264 | 0.0 |
| hybrid - crop | 0.0128107393470412 | 0.0086439433696196 | 0.016923550089433 | 0.0 |


## hybrid_eval.csv

- 格式：CSV（UTF-8 BOM）
- 內容：4 列 × 5 欄
- 大小：0 KB
- 路徑：`bird_data/hybrid_eval.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| 輸入 | str | 4 | 4 |
| macro_f1 | float64 | 4 | 4 |
| ci_lo | float64 | 4 | 4 |
| ci_hi | float64 | 4 | 4 |
| accuracy | float64 | 4 | 4 |


範例列（前 3 列＋隨機列，共 4 列，過長的字串已截斷）：

| 輸入 | macro_f1 | ci_lo | ci_hi | accuracy |
|---|---|---|---|---|
| full | 0.8028070078256281 | 0.7894333876414352 | 0.8155805249675739 | 0.8108762098828324 |
| full448 | 0.9050069274382831 | 0.8953039575910268 | 0.914318216365358 | 0.911360163015792 |
| crop | 0.9146538529518156 | 0.9052180654790364 | 0.9233985901499489 | 0.9211665817626082 |
| hybrid | 0.9274645922988568 | 0.9194597069459488 | 0.9349023840686276 | 0.933774834437086 |


## hybrid_nested_routing.csv

- 格式：CSV（UTF-8 BOM）
- 內容：4 列 × 3 欄
- 大小：0 KB
- 路徑：`bird_data/hybrid_nested_routing.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| crop_mode | str | 4 | 4 |
| crop | int64 | 4 | 3 |
| full448 | int64 | 4 | 3 |


範例列（前 3 列＋隨機列，共 4 列，過長的字串已截斷）：

| crop_mode | crop | full448 |
|---|---|---|
| anchor | 7 | 0 |
| anchor+ext | 0 | 7 |
| full | 0 | 7 |
| lowconf_large | 2 | 5 |


## image_attributes.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,307 列 × 43 欄
- 大小：3901 KB
- 路徑：`bird_data/image_attributes.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 8307 | 8307 |
| observation_id | int64 | 8307 | 4980 |
| user_id | int64 | 8307 | 293 |
| label_id | int64 | 8307 | 34 |
| scientific_name | str | 8307 | 34 |
| common_name_zh | str | 8307 | 34 |
| local_path | str | 8307 | 8307 |
| observed_on | str | 8307 | 993 |
| lat | float64 | 8307 | 4275 |
| lon | float64 | 8307 | 4274 |
| obscured | bool | 8307 | 2 |
| place_guess | str | 8307 | 463 |
| taxon_id | int64 | 8307 | 61 |
| taxon_name_original | str | 8307 | 61 |
| taxon_rank | str | 8307 | 2 |
| quality_grade | str | 8307 | 1 |
| captive | bool | 8307 | 1 |
| common_name_raw | str | 8262 | 55 |
| license | str | 5306 | 6 |
| photo_url_large | str | 8307 | 8307 |
| fetched_at | str | 8307 | 1 |
| split | float64 | 0 | 0 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| bird_area_ratio | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| bbox | float64 | 0 | 0 |
| month | int64 | 8307 | 12 |
| year | int64 | 8307 | 21 |
| download_status | str | 8307 | 1 |
| file_kb | float64 | 8307 | 8206 |
| width | int64 | 8307 | 306 |
| height | int64 | 8307 | 415 |
| mode | str | 8307 | 2 |
| mean_r | float64 | 8307 | 8251 |
| mean_g | float64 | 8307 | 8256 |
| mean_b | float64 | 8307 | 8256 |
| brightness | float64 | 8307 | 8256 |
| long_side | int64 | 8307 | 255 |
| short_side | int64 | 8307 | 439 |
| aspect | float64 | 8307 | 513 |
| megapixels | float64 | 8307 | 586 |
| orientation | str | 8307 | 3 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | observation_id | user_id | label_id | scientific_name | common_name_zh | local_path | observed_on | lat | lon | obscured | place_guess | taxon_id | taxon_name_original | taxon_rank | quality_grade | captive | common_name_raw | license | photo_url_large | fetched_at | split | is_duplicate | blur_score | bird_area_ratio | label_suspect | bbox | month | year | download_status | file_kb | width | height | mode | mean_r | mean_g | mean_b | brightness | long_side | short_side | aspect | megapixels | orientation |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 14487585 | 10427605 | 807946 | 13 | Halcyon smyrnensis | 白胸翡翠 | bird_data/images\Halcyon_smyrnensis\14487585.jpg | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 6 | 2015 | ok_large | 216.3603515625 | 1024 | 678 | RGB | 0.8106314878892734 | 0.8634377703287199 | 0.832091353085352 | 0.8353868704344485 | 1024 | 678 | 1.5103244837758112 | 0.694272 | 橫式 |
| 14487959 | 10427735 | 807946 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\14487959.jpeg | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 | ok_large | 498.529296875 | 1024 | 683 | RGB | 0.6026864930913886 | 0.5302744453044375 | 0.3722876175323931 | 0.5017495186427398 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 |
| 14487962 | 10427736 | 807946 | 33 | Upupa epops | 戴勝 | bird_data/images\Upupa_epops\14487962.jpeg | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 | ok_large | 839.9599609375 | 1024 | 683 | RGB | 0.4993783862229102 | 0.5241173424779269 | 0.3336376454821695 | 0.4523777913943356 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 |
| 212001182 | 125035293 | 3797875 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\212001182.jpg | 2022-07-02 | 24.4509601976 | 118.4380383766 | False | 891 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/212001182/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2022 | ok_large | 280.2431640625 | 1024 | 818 | RGB | 0.5955900286944046 | 0.5436592838354855 | 0.4073637015781922 | 0.5155376713693607 | 1024 | 818 | 1.2518337408312958 | 0.837632 | 橫式 |
| 247501876 | 144230821 | 4295576 | 16 | Lanius schach | 棕背伯勞 | bird_data/images\Lanius_schach\247501876.jpeg | 2022-12-11 | 24.5048973569 | 118.3155191966 | True | Taiwan | 12035 | Lanius schach | species | research | False | 棕背伯勞 | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/247501… | 2026-11-25 | nan | nan | nan | nan | nan | nan | 12 | 2022 | ok_large | 153.556640625 | 1024 | 768 | RGB | 0.472470352073121 | 0.510330339818219 | 0.4067947686887255 | 0.4631984868600216 | 1024 | 768 | 1.3333333333333333 | 0.786432 | 橫式 |


## image_attributes_by_species.csv

- 格式：CSV（UTF-8 BOM）
- 內容：34 列 × 14 欄
- 大小：3 KB
- 路徑：`bird_data/image_attributes_by_species.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| label_id | int64 | 34 | 34 |
| scientific_name | str | 34 | 34 |
| common_name_zh | str | 34 | 34 |
| n | int64 | 34 | 34 |
| long_side_med | float64 | 34 | 1 |
| short_side_med | float64 | 34 | 8 |
| aspect_med | float64 | 34 | 5 |
| file_kb_med | float64 | 34 | 34 |
| pct_small | float64 | 34 | 22 |
| pct_portrait | float64 | 34 | 33 |
| mean_r | float64 | 34 | 28 |
| mean_g | float64 | 34 | 31 |
| mean_b | float64 | 34 | 33 |
| brightness | float64 | 34 | 33 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| label_id | scientific_name | common_name_zh | n | long_side_med | short_side_med | aspect_med | file_kb_med | pct_small | pct_portrait | mean_r | mean_g | mean_b | brightness |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | Acridotheres cristatellus | 八哥 | 465 | 1024.0 | 683.0 | 1.333 | 300.875 | 0.006 | 0.125 | 0.547 | 0.583 | 0.571 | 0.567 |
| 1 | Aethopyga christinae | 叉尾太陽鳥 | 209 | 1024.0 | 697.0 | 1.333 | 370.276 | 0.0 | 0.158 | 0.542 | 0.506 | 0.362 | 0.47 |
| 2 | Anarhynchus alexandrinus | 東方環頸鴴 | 125 | 1024.0 | 768.0 | 1.333 | 296.74 | 0.064 | 0.024 | 0.564 | 0.561 | 0.549 | 0.558 |
| 5 | Ardeola bacchus | 池鷺 | 177 | 1024.0 | 768.0 | 1.333 | 308.572 | 0.0 | 0.051 | 0.486 | 0.492 | 0.418 | 0.465 |
| 32 | Turdus mandarinus | 中國黑鶇 | 232 | 1024.0 | 685.5 | 1.354 | 368.566 | 0.004 | 0.112 | 0.514 | 0.509 | 0.414 | 0.479 |


## metadata_clean.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,307 列 × 30 欄
- 大小：2725 KB
- 路徑：`bird_data/metadata_clean.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 8307 | 8307 |
| observation_id | int64 | 8307 | 4980 |
| user_id | int64 | 8307 | 293 |
| label_id | int64 | 8307 | 34 |
| scientific_name | str | 8307 | 34 |
| common_name_zh | str | 8307 | 34 |
| local_path | str | 8307 | 8307 |
| observed_on | str | 8307 | 993 |
| lat | float64 | 8307 | 4275 |
| lon | float64 | 8307 | 4274 |
| obscured | bool | 8307 | 2 |
| place_guess | str | 8307 | 463 |
| taxon_id | int64 | 8307 | 61 |
| taxon_name_original | str | 8307 | 61 |
| taxon_rank | str | 8307 | 2 |
| quality_grade | str | 8307 | 1 |
| captive | bool | 8307 | 1 |
| common_name_raw | str | 8262 | 55 |
| license | str | 5306 | 6 |
| photo_url_large | str | 8307 | 8307 |
| fetched_at | str | 8307 | 1 |
| split | float64 | 0 | 0 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| bird_area_ratio | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| bbox | float64 | 0 | 0 |
| month | int64 | 8307 | 12 |
| year | int64 | 8307 | 21 |
| download_status | str | 8307 | 1 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | observation_id | user_id | label_id | scientific_name | common_name_zh | local_path | observed_on | lat | lon | obscured | place_guess | taxon_id | taxon_name_original | taxon_rank | quality_grade | captive | common_name_raw | license | photo_url_large | fetched_at | split | is_duplicate | blur_score | bird_area_ratio | label_suspect | bbox | month | year | download_status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 14487585 | 10427605 | 807946 | 13 | Halcyon smyrnensis | 白胸翡翠 | bird_data/images\Halcyon_smyrnensis\14487585.jpg | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 6 | 2015 | ok_large |
| 14487959 | 10427735 | 807946 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\14487959.jpeg | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 | ok_large |
| 14487962 | 10427736 | 807946 | 33 | Upupa epops | 戴勝 | bird_data/images\Upupa_epops\14487962.jpeg | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 | ok_large |
| 212001182 | 125035293 | 3797875 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\212001182.jpg | 2022-07-02 | 24.4509601976 | 118.4380383766 | False | 891 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/212001182/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2022 | ok_large |
| 247501876 | 144230821 | 4295576 | 16 | Lanius schach | 棕背伯勞 | bird_data/images\Lanius_schach\247501876.jpeg | 2022-12-11 | 24.5048973569 | 118.3155191966 | True | Taiwan | 12035 | Lanius schach | species | research | False | 棕背伯勞 | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/247501… | 2026-11-25 | nan | nan | nan | nan | nan | nan | 12 | 2022 | ok_large |


## metadata_crop.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,307 列 × 63 欄
- 大小：5500 KB
- 路徑：`bird_data/metadata_crop.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 8307 | 8307 |
| observation_id | int64 | 8307 | 4980 |
| user_id | int64 | 8307 | 293 |
| label_id | int64 | 8307 | 34 |
| scientific_name | str | 8307 | 34 |
| common_name_zh | str | 8307 | 34 |
| local_path | str | 8307 | 8307 |
| observed_on | str | 8307 | 993 |
| lat | float64 | 8307 | 4275 |
| lon | float64 | 8307 | 4274 |
| obscured | bool | 8307 | 2 |
| place_guess | str | 8307 | 463 |
| taxon_id | int64 | 8307 | 61 |
| taxon_name_original | str | 8307 | 61 |
| taxon_rank | str | 8307 | 2 |
| quality_grade | str | 8307 | 1 |
| captive | bool | 8307 | 1 |
| common_name_raw | str | 8262 | 55 |
| license | str | 5306 | 6 |
| photo_url_large | str | 8307 | 8307 |
| fetched_at | str | 8307 | 1 |
| split | float64 | 0 | 0 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| month | int64 | 8307 | 12 |
| year | int64 | 8307 | 21 |
| download_status | str | 8307 | 1 |
| file_kb | float64 | 8307 | 8206 |
| width | int64 | 8307 | 306 |
| height | int64 | 8307 | 415 |
| mode | str | 8307 | 2 |
| mean_r | float64 | 8307 | 8251 |
| mean_g | float64 | 8307 | 8256 |
| mean_b | float64 | 8307 | 8256 |
| brightness | float64 | 8307 | 8256 |
| long_side | int64 | 8307 | 255 |
| short_side | int64 | 8307 | 439 |
| aspect | float64 | 8307 | 513 |
| megapixels | float64 | 8307 | 586 |
| orientation | str | 8307 | 3 |
| n_birds | int64 | 8307 | 45 |
| bird_area_ratio | float64 | 7748 | 7672 |
| bird_conf | float64 | 7748 | 481 |
| bbox | str | 7748 | 7699 |
| cx | float64 | 7748 | 3715 |
| cy | float64 | 7748 | 4224 |
| total_area_ratio | float64 | 7748 | 7674 |
| max_conf_any | float64 | 8307 | 554 |
| bird_px_at_224 | float64 | 7748 | 7684 |
| is_gif | bool | 8307 | 1 |
| crop_path | str | 8307 | 8307 |
| crop_mode | str | 8307 | 4 |
| n_anchor | int64 | 8307 | 45 |
| n_used | int64 | 8307 | 52 |
| crop_x0 | int64 | 8307 | 663 |
| crop_y0 | int64 | 8307 | 592 |
| crop_x1 | int64 | 8307 | 766 |
| crop_y1 | int64 | 8307 | 695 |
| crop_w | int64 | 8307 | 766 |
| crop_h | int64 | 8307 | 631 |
| img_w | int64 | 8307 | 306 |
| img_h | int64 | 8307 | 415 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | observation_id | user_id | label_id | scientific_name | common_name_zh | local_path | observed_on | lat | lon | obscured | place_guess | taxon_id | taxon_name_original | taxon_rank | quality_grade | captive | common_name_raw | license | photo_url_large | fetched_at | split | is_duplicate | blur_score | label_suspect | month | year | download_status | file_kb | width | height | mode | mean_r | mean_g | mean_b | brightness | long_side | short_side | aspect | megapixels | orientation | n_birds | bird_area_ratio | bird_conf | bbox | cx | cy | total_area_ratio | max_conf_any | bird_px_at_224 | is_gif | crop_path | crop_mode | n_anchor | n_used | crop_x0 | crop_y0 | crop_x1 | crop_y1 | crop_w | crop_h | img_w | img_h |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 14487585 | 10427605 | 807946 | 13 | Halcyon smyrnensis | 白胸翡翠 | bird_data/images\Halcyon_smyrnensis\14487585.jpg | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | nan | 6 | 2015 | ok_large | 216.3603515625 | 1024 | 678 | RGB | 0.8106314878892734 | 0.8634377703287199 | 0.832091353085352 | 0.8353868704344485 | 1024 | 678 | 1.5103244837758112 | 0.694272 | 橫式 | 1 | 0.0166607999999999 | 0.927 | 0.4736,0.4358,0.5537,0.6438 | 0.5136499999999999 | 0.5398000000000001 | 0.0166607999999999 | 0.927 | 28.913185587202243 | False | bird_data/crops\Halcyon_smyrnensis\14487585.jpg | anchor | 1 | 1 | 414 | 254 | 638 | 478 | 224 | 224 | 1024 | 678 |
| 14487959 | 10427735 | 807946 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\14487959.jpeg | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | nan | 7 | 2017 | ok_large | 498.529296875 | 1024 | 683 | RGB | 0.6026864930913886 | 0.5302744453044375 | 0.3722876175323931 | 0.5017495186427398 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 | 1 | 0.13322382 | 0.905 | 0.2100,0.3001,0.4722,0.8082 | 0.3411 | 0.55415 | 0.13322382 | 0.905 | 81.75963791700646 | False | bird_data/crops\Merops_philippinus\14487959.jpg | anchor | 1 | 1 | 161 | 136 | 537 | 621 | 376 | 485 | 1024 | 683 |
| 14487962 | 10427736 | 807946 | 33 | Upupa epops | 戴勝 | bird_data/images\Upupa_epops\14487962.jpeg | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | nan | 7 | 2017 | ok_large | 839.9599609375 | 1024 | 683 | RGB | 0.4993783862229102 | 0.5241173424779269 | 0.3336376454821695 | 0.4523777913943356 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 | 1 | 0.2190505599999999 | 0.934 | 0.3049,0.4590,0.7148,0.9934 | 0.50985 | 0.7262 | 0.2190505599999999 | 0.934 | 104.83835604663015 | False | bird_data/crops\Upupa_epops\14487962.jpg | anchor | 1 | 1 | 228 | 172 | 816 | 683 | 588 | 511 | 1024 | 683 |
| 212001182 | 125035293 | 3797875 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\212001182.jpg | 2022-07-02 | 24.4509601976 | 118.4380383766 | False | 891 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/212001182/large.jpg | 2026-11-25 | nan | nan | nan | nan | 7 | 2022 | ok_large | 280.2431640625 | 1024 | 818 | RGB | 0.5955900286944046 | 0.5436592838354855 | 0.4073637015781922 | 0.5155376713693607 | 1024 | 818 | 1.2518337408312958 | 0.837632 | 橫式 | 8 | 0.0351994999999999 | 0.887 | 0.4248,0.0715,0.5830,0.2940 | 0.5039 | 0.18275 | 0.1306432899999999 | 0.9 | 42.02582672595507 | False | bird_data/crops\Merops_philippinus\212001182.jpg | anchor | 8 | 8 | 302 | 0 | 783 | 818 | 481 | 818 | 1024 | 818 |
| 247501876 | 144230821 | 4295576 | 16 | Lanius schach | 棕背伯勞 | bird_data/images\Lanius_schach\247501876.jpeg | 2022-12-11 | 24.5048973569 | 118.3155191966 | True | Taiwan | 12035 | Lanius schach | species | research | False | 棕背伯勞 | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/247501… | 2026-11-25 | nan | nan | nan | nan | 12 | 2022 | ok_large | 153.556640625 | 1024 | 768 | RGB | 0.472470352073121 | 0.510330339818219 | 0.4067947686887255 | 0.4631984868600216 | 1024 | 768 | 1.3333333333333333 | 0.786432 | 橫式 | 1 | 0.11915945 | 0.899 | 0.3269,0.4453,0.7354,0.7370 | 0.53115 | 0.59115 | 0.11915945 | 0.899 | 77.32363521718311 | False | bird_data/crops\Lanius_schach\247501876.jpg | anchor | 1 | 1 | 251 | 297 | 837 | 611 | 586 | 314 | 1024 | 768 |


## metadata_detect.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,307 列 × 53 欄
- 大小：4908 KB
- 路徑：`bird_data/metadata_detect.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 8307 | 8307 |
| observation_id | int64 | 8307 | 4980 |
| user_id | int64 | 8307 | 293 |
| label_id | int64 | 8307 | 34 |
| scientific_name | str | 8307 | 34 |
| common_name_zh | str | 8307 | 34 |
| local_path | str | 8307 | 8307 |
| observed_on | str | 8307 | 993 |
| lat | float64 | 8307 | 4275 |
| lon | float64 | 8307 | 4274 |
| obscured | bool | 8307 | 2 |
| place_guess | str | 8307 | 463 |
| taxon_id | int64 | 8307 | 61 |
| taxon_name_original | str | 8307 | 61 |
| taxon_rank | str | 8307 | 2 |
| quality_grade | str | 8307 | 1 |
| captive | bool | 8307 | 1 |
| common_name_raw | str | 8262 | 55 |
| license | str | 5306 | 6 |
| photo_url_large | str | 8307 | 8307 |
| fetched_at | str | 8307 | 1 |
| split | float64 | 0 | 0 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| month | int64 | 8307 | 12 |
| year | int64 | 8307 | 21 |
| download_status | str | 8307 | 1 |
| file_kb | float64 | 8307 | 8206 |
| width | int64 | 8307 | 306 |
| height | int64 | 8307 | 415 |
| mode | str | 8307 | 2 |
| mean_r | float64 | 8307 | 8251 |
| mean_g | float64 | 8307 | 8256 |
| mean_b | float64 | 8307 | 8256 |
| brightness | float64 | 8307 | 8256 |
| long_side | int64 | 8307 | 255 |
| short_side | int64 | 8307 | 439 |
| aspect | float64 | 8307 | 513 |
| megapixels | float64 | 8307 | 586 |
| orientation | str | 8307 | 3 |
| img_w | int64 | 8307 | 306 |
| img_h | int64 | 8307 | 415 |
| n_birds | int64 | 8307 | 45 |
| bird_area_ratio | float64 | 7748 | 7672 |
| bird_conf | float64 | 7748 | 481 |
| bbox | str | 7748 | 7699 |
| cx | float64 | 7748 | 3715 |
| cy | float64 | 7748 | 4224 |
| total_area_ratio | float64 | 7748 | 7674 |
| max_conf_any | float64 | 8307 | 554 |
| bird_px_at_224 | float64 | 7748 | 7684 |
| is_gif | bool | 8307 | 1 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | observation_id | user_id | label_id | scientific_name | common_name_zh | local_path | observed_on | lat | lon | obscured | place_guess | taxon_id | taxon_name_original | taxon_rank | quality_grade | captive | common_name_raw | license | photo_url_large | fetched_at | split | is_duplicate | blur_score | label_suspect | month | year | download_status | file_kb | width | height | mode | mean_r | mean_g | mean_b | brightness | long_side | short_side | aspect | megapixels | orientation | img_w | img_h | n_birds | bird_area_ratio | bird_conf | bbox | cx | cy | total_area_ratio | max_conf_any | bird_px_at_224 | is_gif |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 14487585 | 10427605 | 807946 | 13 | Halcyon smyrnensis | 白胸翡翠 | bird_data/images\Halcyon_smyrnensis\14487585.jpg | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | nan | 6 | 2015 | ok_large | 216.3603515625 | 1024 | 678 | RGB | 0.8106314878892734 | 0.8634377703287199 | 0.832091353085352 | 0.8353868704344485 | 1024 | 678 | 1.5103244837758112 | 0.694272 | 橫式 | 1024 | 678 | 1 | 0.0166607999999999 | 0.927 | 0.4736,0.4358,0.5537,0.6438 | 0.5136499999999999 | 0.5398000000000001 | 0.0166607999999999 | 0.927 | 28.913185587202243 | False |
| 14487959 | 10427735 | 807946 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\14487959.jpeg | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | nan | 7 | 2017 | ok_large | 498.529296875 | 1024 | 683 | RGB | 0.6026864930913886 | 0.5302744453044375 | 0.3722876175323931 | 0.5017495186427398 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 | 1024 | 683 | 1 | 0.13322382 | 0.905 | 0.2100,0.3001,0.4722,0.8082 | 0.3411 | 0.55415 | 0.13322382 | 0.905 | 81.75963791700646 | False |
| 14487962 | 10427736 | 807946 | 33 | Upupa epops | 戴勝 | bird_data/images\Upupa_epops\14487962.jpeg | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | nan | 7 | 2017 | ok_large | 839.9599609375 | 1024 | 683 | RGB | 0.4993783862229102 | 0.5241173424779269 | 0.3336376454821695 | 0.4523777913943356 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 | 1024 | 683 | 1 | 0.2190505599999999 | 0.934 | 0.3049,0.4590,0.7148,0.9934 | 0.50985 | 0.7262 | 0.2190505599999999 | 0.934 | 104.83835604663015 | False |
| 212001182 | 125035293 | 3797875 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\212001182.jpg | 2022-07-02 | 24.4509601976 | 118.4380383766 | False | 891 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/212001182/large.jpg | 2026-11-25 | nan | nan | nan | nan | 7 | 2022 | ok_large | 280.2431640625 | 1024 | 818 | RGB | 0.5955900286944046 | 0.5436592838354855 | 0.4073637015781922 | 0.5155376713693607 | 1024 | 818 | 1.2518337408312958 | 0.837632 | 橫式 | 1024 | 818 | 8 | 0.0351994999999999 | 0.887 | 0.4248,0.0715,0.5830,0.2940 | 0.5039 | 0.18275 | 0.1306432899999999 | 0.9 | 42.02582672595507 | False |
| 247501876 | 144230821 | 4295576 | 16 | Lanius schach | 棕背伯勞 | bird_data/images\Lanius_schach\247501876.jpeg | 2022-12-11 | 24.5048973569 | 118.3155191966 | True | Taiwan | 12035 | Lanius schach | species | research | False | 棕背伯勞 | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/247501… | 2026-11-25 | nan | nan | nan | nan | 12 | 2022 | ok_large | 153.556640625 | 1024 | 768 | RGB | 0.472470352073121 | 0.510330339818219 | 0.4067947686887255 | 0.4631984868600216 | 1024 | 768 | 1.3333333333333333 | 0.786432 | 橫式 | 1024 | 768 | 1 | 0.11915945 | 0.899 | 0.3269,0.4453,0.7354,0.7370 | 0.53115 | 0.59115 | 0.11915945 | 0.899 | 77.32363521718311 | False |


## metadata_split.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,307 列 × 65 欄
- 大小：5747 KB
- 路徑：`bird_data/metadata_split.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 8307 | 8307 |
| observation_id | int64 | 8307 | 4980 |
| user_id | int64 | 8307 | 293 |
| label_id | int64 | 8307 | 34 |
| scientific_name | str | 8307 | 34 |
| common_name_zh | str | 8307 | 34 |
| local_path | str | 8307 | 8307 |
| observed_on | str | 8307 | 993 |
| lat | float64 | 8307 | 4275 |
| lon | float64 | 8307 | 4274 |
| obscured | bool | 8307 | 2 |
| place_guess | str | 8307 | 463 |
| taxon_id | int64 | 8307 | 61 |
| taxon_name_original | str | 8307 | 61 |
| taxon_rank | str | 8307 | 2 |
| quality_grade | str | 8307 | 1 |
| captive | bool | 8307 | 1 |
| common_name_raw | str | 8262 | 55 |
| license | str | 5306 | 6 |
| photo_url_large | str | 8307 | 8307 |
| fetched_at | str | 8307 | 1 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| month | int64 | 8307 | 12 |
| year | int64 | 8307 | 21 |
| download_status | str | 8307 | 1 |
| file_kb | float64 | 8307 | 8206 |
| width | int64 | 8307 | 306 |
| height | int64 | 8307 | 415 |
| mode | str | 8307 | 2 |
| mean_r | float64 | 8307 | 8251 |
| mean_g | float64 | 8307 | 8256 |
| mean_b | float64 | 8307 | 8256 |
| brightness | float64 | 8307 | 8256 |
| long_side | int64 | 8307 | 255 |
| short_side | int64 | 8307 | 439 |
| aspect | float64 | 8307 | 513 |
| megapixels | float64 | 8307 | 586 |
| orientation | str | 8307 | 3 |
| n_birds | int64 | 8307 | 45 |
| bird_area_ratio | float64 | 7748 | 7672 |
| bird_conf | float64 | 7748 | 481 |
| bbox | str | 7748 | 7699 |
| cx | float64 | 7748 | 3715 |
| cy | float64 | 7748 | 4224 |
| total_area_ratio | float64 | 7748 | 7674 |
| max_conf_any | float64 | 8307 | 554 |
| bird_px_at_224 | float64 | 7748 | 7684 |
| is_gif | bool | 8307 | 1 |
| crop_path | str | 8307 | 8307 |
| crop_mode | str | 8307 | 4 |
| n_anchor | int64 | 8307 | 45 |
| n_used | int64 | 8307 | 52 |
| crop_x0 | int64 | 8307 | 663 |
| crop_y0 | int64 | 8307 | 592 |
| crop_x1 | int64 | 8307 | 766 |
| crop_y1 | int64 | 8307 | 695 |
| crop_w | int64 | 8307 | 766 |
| crop_h | int64 | 8307 | 631 |
| img_w | int64 | 8307 | 306 |
| img_h | int64 | 8307 | 415 |
| group_id | str | 8307 | 3887 |
| split | str | 8307 | 4 |
| fold | int64 | 8307 | 8 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | observation_id | user_id | label_id | scientific_name | common_name_zh | local_path | observed_on | lat | lon | obscured | place_guess | taxon_id | taxon_name_original | taxon_rank | quality_grade | captive | common_name_raw | license | photo_url_large | fetched_at | is_duplicate | blur_score | label_suspect | month | year | download_status | file_kb | width | height | mode | mean_r | mean_g | mean_b | brightness | long_side | short_side | aspect | megapixels | orientation | n_birds | bird_area_ratio | bird_conf | bbox | cx | cy | total_area_ratio | max_conf_any | bird_px_at_224 | is_gif | crop_path | crop_mode | n_anchor | n_used | crop_x0 | crop_y0 | crop_x1 | crop_y1 | crop_w | crop_h | img_w | img_h | group_id | split | fold |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 14487585 | 10427605 | 807946 | 13 | Halcyon smyrnensis | 白胸翡翠 | bird_data/images\Halcyon_smyrnensis\14487585.jpg | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | 6 | 2015 | ok_large | 216.3603515625 | 1024 | 678 | RGB | 0.8106314878892734 | 0.8634377703287199 | 0.832091353085352 | 0.8353868704344485 | 1024 | 678 | 1.5103244837758112 | 0.694272 | 橫式 | 1 | 0.0166607999999999 | 0.927 | 0.4736,0.4358,0.5537,0.6438 | 0.5136499999999999 | 0.5398000000000001 | 0.0166607999999999 | 0.927 | 28.913185587202243 | False | bird_data/crops\Halcyon_smyrnensis\14487585.jpg | anchor | 1 | 1 | 414 | 254 | 638 | 478 | 224 | 224 | 1024 | 678 | u807946_2015-06-16_s13 | train | 3 |
| 14487959 | 10427735 | 807946 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\14487959.jpeg | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | 7 | 2017 | ok_large | 498.529296875 | 1024 | 683 | RGB | 0.6026864930913886 | 0.5302744453044375 | 0.3722876175323931 | 0.5017495186427398 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 | 1 | 0.13322382 | 0.905 | 0.2100,0.3001,0.4722,0.8082 | 0.3411 | 0.55415 | 0.13322382 | 0.905 | 81.75963791700646 | False | bird_data/crops\Merops_philippinus\14487959.jpg | anchor | 1 | 1 | 161 | 136 | 537 | 621 | 376 | 485 | 1024 | 683 | u807946_2017-07-08_s17 | test | 0 |
| 14487962 | 10427736 | 807946 | 33 | Upupa epops | 戴勝 | bird_data/images\Upupa_epops\14487962.jpeg | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | 7 | 2017 | ok_large | 839.9599609375 | 1024 | 683 | RGB | 0.4993783862229102 | 0.5241173424779269 | 0.3336376454821695 | 0.4523777913943356 | 1024 | 683 | 1.499267935578331 | 0.699392 | 橫式 | 1 | 0.2190505599999999 | 0.934 | 0.3049,0.4590,0.7148,0.9934 | 0.50985 | 0.7262 | 0.2190505599999999 | 0.934 | 104.83835604663015 | False | bird_data/crops\Upupa_epops\14487962.jpg | anchor | 1 | 1 | 228 | 172 | 816 | 683 | 588 | 511 | 1024 | 683 | u807946_2017-07-08_s33 | train | 5 |
| 212001182 | 125035293 | 3797875 | 17 | Merops philippinus | 栗喉蜂虎 | bird_data/images\Merops_philippinus\212001182.jpg | 2022-07-02 | 24.4509601976 | 118.4380383766 | False | 891 | 2212 | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/212001182/large.jpg | 2026-11-25 | nan | nan | nan | 7 | 2022 | ok_large | 280.2431640625 | 1024 | 818 | RGB | 0.5955900286944046 | 0.5436592838354855 | 0.4073637015781922 | 0.5155376713693607 | 1024 | 818 | 1.2518337408312958 | 0.837632 | 橫式 | 8 | 0.0351994999999999 | 0.887 | 0.4248,0.0715,0.5830,0.2940 | 0.5039 | 0.18275 | 0.1306432899999999 | 0.9 | 42.02582672595507 | False | bird_data/crops\Merops_philippinus\212001182.jpg | anchor | 8 | 8 | 302 | 0 | 783 | 818 | 481 | 818 | 1024 | 818 | u3797875_2022-07-02_s17 | train | 2 |
| 247501876 | 144230821 | 4295576 | 16 | Lanius schach | 棕背伯勞 | bird_data/images\Lanius_schach\247501876.jpeg | 2022-12-11 | 24.5048973569 | 118.3155191966 | True | Taiwan | 12035 | Lanius schach | species | research | False | 棕背伯勞 | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/247501… | 2026-11-25 | nan | nan | nan | 12 | 2022 | ok_large | 153.556640625 | 1024 | 768 | RGB | 0.472470352073121 | 0.510330339818219 | 0.4067947686887255 | 0.4631984868600216 | 1024 | 768 | 1.3333333333333333 | 0.786432 | 橫式 | 1 | 0.11915945 | 0.899 | 0.3269,0.4453,0.7354,0.7370 | 0.53115 | 0.59115 | 0.11915945 | 0.899 | 77.32363521718311 | False | bird_data/crops\Lanius_schach\247501876.jpg | anchor | 1 | 1 | 251 | 297 | 837 | 611 | 586 | 314 | 1024 | 768 | u4295576_2022-12-11_s16 | test | 0 |


## misclassified_crop.csv

- 格式：CSV（UTF-8 BOM）
- 內容：619 列 × 9 欄
- 大小：94 KB
- 路徑：`bird_data/misclassified_crop.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 619 | 619 |
| 真實 | str | 619 | 34 |
| 預測 | str | 619 | 34 |
| conf_crop | float64 | 619 | 593 |
| ok_full | bool | 619 | 2 |
| crop_mode | str | 619 | 4 |
| bird_area_ratio | float64 | 390 | 386 |
| crop_path | str | 619 | 619 |
| local_path | str | 619 | 619 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | 真實 | 預測 | conf_crop | ok_full | crop_mode | bird_area_ratio | crop_path | local_path |
|---|---|---|---|---|---|---|---|---|
| 658598373 | 斑翡翠 | 蠣鴴 | 0.994 | False | anchor | 0.0386089499999999 | bird_data/crops\Ceryle_rudis\658598373.jpg | bird_data/images\Ceryle_rudis\658598373.jpg |
| 338555089 | 珠頸斑鳩 | 紅鳩 | 0.9847 | False | anchor | 0.15121875 | bird_data/crops\Spilopelia_chinensis\338555089.jpg | bird_data/images\Spilopelia_chinensis\338555089.jpeg |
| 158325109 | 小桑鳲 | 高蹺鴴 | 0.9832 | False | anchor | 0.04574836 | bird_data/crops\Eophona_migratoria\158325109.jpg | bird_data/images\Eophona_migratoria\158325109.jpeg |
| 759590888 | 鸕鷀 | 冠鸊鷉 | 0.8016 | False | full | nan | bird_data/crops\Phalacrocorax_carbo\759590888.jpg | bird_data/images\Phalacrocorax_carbo\759590888.jpg |
| 337384274 | 戴勝 | 鸕鷀 | 0.2409 | False | anchor+ext | 0.00298572 | bird_data/crops\Upupa_epops\337384274.jpg | bird_data/images\Upupa_epops\337384274.jpeg |


## models_info.json

- 格式：JSON
- 內容：dict，頂層鍵：['sklearn', 'trained_on', 'created', 'models']
- 大小：1 KB
- 路徑：`bird_data/models_info.json`


## observations.csv

- 格式：CSV（UTF-8 BOM）
- 內容：14,582 列 × 26 欄
- 大小：3812 KB
- 路徑：`bird_data/observations.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| observation_id | int64 | 14582 | 8647 |
| photo_id | int64 | 14582 | 14579 |
| user_id | int64 | 14582 | 327 |
| observed_on | str | 14582 | 1499 |
| lat | float64 | 14582 | 7259 |
| lon | float64 | 14582 | 7215 |
| obscured | bool | 14582 | 2 |
| place_guess | str | 14582 | 627 |
| taxon_id | int64 | 14582 | 360 |
| scientific_name | str | 14582 | 285 |
| taxon_name_original | str | 14582 | 360 |
| taxon_rank | str | 14582 | 3 |
| quality_grade | str | 14582 | 1 |
| captive | bool | 14582 | 1 |
| common_name | str | 14476 | 331 |
| license | str | 9994 | 6 |
| photo_url_large | str | 14582 | 14579 |
| fetched_at | str | 14582 | 1 |
| split | float64 | 0 | 0 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| bird_area_ratio | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| bbox | float64 | 0 | 0 |
| month | int64 | 14582 | 12 |
| year | int64 | 14582 | 22 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| observation_id | photo_id | user_id | observed_on | lat | lon | obscured | place_guess | taxon_id | scientific_name | taxon_name_original | taxon_rank | quality_grade | captive | common_name | license | photo_url_large | fetched_at | split | is_duplicate | blur_score | bird_area_ratio | label_suspect | bbox | month | year |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10427605 | 14487585 | 807946 | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 6 | 2015 |
| 10427735 | 14487959 | 807946 | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 |
| 10427736 | 14487962 | 807946 | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 |
| 334592785 | 607654935 | 8582822 | 2026-01-09 | 24.4937734506 | 118.5759952999 | True | Taiwan | 2662 | Ceryle rudis | Ceryle rudis | species | research | False | 斑翡翠 | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/607654… | 2026-11-25 | nan | nan | nan | nan | nan | nan | 1 | 2026 |
| 340583218 | 619811528 | 946452 | 2025-12-26 | 24.4234441211 | 118.2231694327 | False | Kinmen, Fujian, Taiwan | 630130 | Amaurornis phoenicurus | Amaurornis phoenicurus phoenicurus | subspecies | research | False | 白腹秧雞(指名亞種) | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/619811… | 2026-11-25 | nan | nan | nan | nan | nan | nan | 12 | 2025 |


## observations_top30.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,326 列 × 26 欄
- 大小：2156 KB
- 路徑：`bird_data/observations_top30.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| observation_id | int64 | 8326 | 4980 |
| photo_id | int64 | 8326 | 8326 |
| user_id | int64 | 8326 | 293 |
| observed_on | str | 8326 | 993 |
| lat | float64 | 8326 | 4275 |
| lon | float64 | 8326 | 4274 |
| obscured | bool | 8326 | 2 |
| place_guess | str | 8326 | 463 |
| taxon_id | int64 | 8326 | 61 |
| scientific_name | str | 8326 | 34 |
| taxon_name_original | str | 8326 | 61 |
| taxon_rank | str | 8326 | 2 |
| quality_grade | str | 8326 | 1 |
| captive | bool | 8326 | 1 |
| common_name | str | 8281 | 55 |
| license | str | 5325 | 6 |
| photo_url_large | str | 8326 | 8326 |
| fetched_at | str | 8326 | 1 |
| split | float64 | 0 | 0 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| bird_area_ratio | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| bbox | float64 | 0 | 0 |
| month | int64 | 8326 | 12 |
| year | int64 | 8326 | 21 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| observation_id | photo_id | user_id | observed_on | lat | lon | obscured | place_guess | taxon_id | scientific_name | taxon_name_original | taxon_rank | quality_grade | captive | common_name | license | photo_url_large | fetched_at | split | is_duplicate | blur_score | bird_area_ratio | label_suspect | bbox | month | year |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10427605 | 14487585 | 807946 | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 6 | 2015 |
| 10427735 | 14487959 | 807946 | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 |
| 10427736 | 14487962 | 807946 | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 |
| 71594316 | 116587865 | 1998256 | 2021-03-04 | 24.5643233233 | 118.2644131884 | True | Taiwan | 204519 | Halcyon smyrnensis | Halcyon smyrnensis | species | research | False | 白胸翡翠 | cc-by-nc | https://inaturalist-open-data.s3.amazonaws.com/photos/116587… | 2026-11-25 | nan | nan | nan | nan | nan | nan | 3 | 2021 |
| 121051265 | 204803135 | 725730 | 2021-12-27 | 24.4099760776 | 118.3264346508 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/204803135/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 12 | 2021 |


## observations_top30_paths.csv

- 格式：CSV（UTF-8 BOM）
- 內容：8,310 列 × 28 欄
- 大小：2625 KB
- 路徑：`bird_data/observations_top30_paths.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| observation_id | int64 | 8310 | 4980 |
| photo_id | int64 | 8310 | 8310 |
| user_id | int64 | 8310 | 293 |
| observed_on | str | 8310 | 993 |
| lat | float64 | 8310 | 4275 |
| lon | float64 | 8310 | 4274 |
| obscured | bool | 8310 | 2 |
| place_guess | str | 8310 | 463 |
| taxon_id | int64 | 8310 | 61 |
| scientific_name | str | 8310 | 34 |
| taxon_name_original | str | 8310 | 61 |
| taxon_rank | str | 8310 | 2 |
| quality_grade | str | 8310 | 1 |
| captive | bool | 8310 | 1 |
| common_name | str | 8265 | 55 |
| license | str | 5309 | 6 |
| photo_url_large | str | 8310 | 8310 |
| fetched_at | str | 8310 | 1 |
| split | float64 | 0 | 0 |
| is_duplicate | float64 | 0 | 0 |
| blur_score | float64 | 0 | 0 |
| bird_area_ratio | float64 | 0 | 0 |
| label_suspect | float64 | 0 | 0 |
| bbox | float64 | 0 | 0 |
| month | int64 | 8310 | 12 |
| year | int64 | 8310 | 21 |
| local_path | str | 8310 | 8310 |
| download_status | str | 8310 | 1 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| observation_id | photo_id | user_id | observed_on | lat | lon | obscured | place_guess | taxon_id | scientific_name | taxon_name_original | taxon_rank | quality_grade | captive | common_name | license | photo_url_large | fetched_at | split | is_duplicate | blur_score | bird_area_ratio | label_suspect | bbox | month | year | local_path | download_status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10427605 | 14487585 | 807946 | 2015-06-16 | 24.5256596017 | 118.2048219248 | True | Taiwan | 710914 | Halcyon smyrnensis | Halcyon smyrnensis fokiensis | subspecies | research | False | nan | nan | https://static.inaturalist.org/photos/14487585/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 6 | 2015 | bird_data/images\Halcyon_smyrnensis\14487585.jpg | ok_large |
| 10427735 | 14487959 | 807946 | 2017-07-08 | 24.4493726 | 118.3766352 | False | 金門縣 | 2212 | Merops philippinus | Merops philippinus | species | research | False | 栗喉蜂虎 | nan | https://static.inaturalist.org/photos/14487959/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 | bird_data/images\Merops_philippinus\14487959.jpeg | ok_large |
| 10427736 | 14487962 | 807946 | 2017-07-08 | 24.4908768009 | 118.4047070844 | False | Kinmen, TW-FK, TW | 20969 | Upupa epops | Upupa epops | species | research | False | 戴勝 | nan | https://static.inaturalist.org/photos/14487962/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 7 | 2017 | bird_data/images\Upupa_epops\14487962.jpeg | ok_large |
| 137940717 | 235676643 | 2847939 | 2022-10-07 | 24.4140407527 | 118.2269448663 | False | 烈嶼鄉邮政编码: 894 | 2935 | Streptopelia tranquebarica | Streptopelia tranquebarica | species | research | False | 紅鳩 | nan | https://static.inaturalist.org/photos/235676643/large.jpeg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 10 | 2022 | bird_data/images\Streptopelia_tranquebarica\235676643.jpeg | ok_large |
| 333848389 | 606137424 | 8943139 | 2026-01-05 | 24.4042218061 | 118.3988312676 | True | Taiwan | 204519 | Halcyon smyrnensis | Halcyon smyrnensis | species | research | False | 白胸翡翠 | nan | https://static.inaturalist.org/photos/606137424/large.jpg | 2026-11-25 | nan | nan | nan | nan | nan | nan | 1 | 2026 | bird_data/images\Halcyon_smyrnensis\606137424.jpg | ok_large |


## possible_label_errors.csv

- 格式：CSV（UTF-8 BOM）
- 內容：55 列 × 11 欄
- 大小：10 KB
- 路徑：`bird_data/possible_label_errors.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| review_no | int64 | 55 | 55 |
| photo_id | int64 | 55 | 55 |
| 真實 | str | 55 | 25 |
| 預測 | str | 55 | 21 |
| conf_crop | float64 | 55 | 53 |
| 人工判斷 | float64 | 0 | 0 |
| 備註 | float64 | 0 | 0 |
| inat_url | str | 55 | 44 |
| pred_full | int64 | 55 | 22 |
| crop_path | str | 55 | 55 |
| local_path | str | 55 | 55 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| review_no | photo_id | 真實 | 預測 | conf_crop | 人工判斷 | 備註 | inat_url | pred_full | crop_path | local_path |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 658598373 | 斑翡翠 | 蠣鴴 | 0.994 | nan | nan | https://www.inaturalist.org/observations/360906510 | 12 | bird_data/crops\Ceryle_rudis\658598373.jpg | bird_data/images\Ceryle_rudis\658598373.jpg |
| 2 | 338555089 | 珠頸斑鳩 | 紅鳩 | 0.9847 | nan | nan | https://www.inaturalist.org/observations/192807579 | 30 | bird_data/crops\Spilopelia_chinensis\338555089.jpg | bird_data/images\Spilopelia_chinensis\338555089.jpeg |
| 3 | 158325109 | 小桑鳲 | 高蹺鴴 | 0.9832 | nan | nan | https://www.inaturalist.org/observations/95372858 | 14 | bird_data/crops\Eophona_migratoria\158325109.jpg | bird_data/images\Eophona_migratoria\158325109.jpeg |
| 32 | 311278376 | 珠頸斑鳩 | 紅鳩 | 0.8674 | nan | nan | https://www.inaturalist.org/observations/178846173 | 8 | bird_data/crops\Spilopelia_chinensis\311278376.jpg | bird_data/images\Spilopelia_chinensis\311278376.jpeg |
| 41 | 275419416 | 魚鷹 | 黑鳶 | 0.842 | nan | nan | https://www.inaturalist.org/observations/159421494 | 18 | bird_data/crops\Pandion_haliaetus\275419416.jpg | bird_data/images\Pandion_haliaetus\275419416.png |


## species_counts.csv

- 格式：CSV（UTF-8 BOM）
- 內容：285 列 × 3 欄
- 大小：9 KB
- 路徑：`bird_data/species_counts.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| scientific_name | str | 285 | 285 |
| common_name | str | 285 | 285 |
| n_observations | int64 | 285 | 86 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| scientific_name | common_name | n_observations |
|---|---|---|
| Upupa epops | 戴勝 | 355 |
| Acridotheres cristatellus | 八哥 | 298 |
| Lanius schach | 棕背伯勞 | 257 |
| Turdus eunomus | 斑點鶇 | 12 |
| Sturnia sinensis | 灰背椋鳥 | 35 |


## species_counts_raw.csv

- 格式：CSV（UTF-8 BOM）
- 內容：285 列 × 6 欄
- 大小：18 KB
- 路徑：`bird_data/species_counts_raw.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| taxon_id | int64 | 285 | 285 |
| scientific_name | str | 285 | 285 |
| rank | str | 285 | 1 |
| species_name | str | 285 | 285 |
| common_name | str | 285 | 285 |
| n_observations | int64 | 285 | 86 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| taxon_id | scientific_name | rank | species_name | common_name | n_observations |
|---|---|---|---|---|---|
| 20969 | Upupa epops | species | Upupa epops | 戴勝 | 355 |
| 14872 | Acridotheres cristatellus | species | Acridotheres cristatellus | 八哥 | 298 |
| 12035 | Lanius schach | species | Lanius schach | 棕背伯勞 | 257 |
| 7120 | Cairina moschata | species | Cairina moschata | 番鴨 | 12 |
| 145102 | Sturnia sinensis | species | Sturnia sinensis | 灰背椋鳥 | 35 |


## species_name_map.csv

- 格式：CSV（UTF-8 BOM）
- 內容：34 列 × 3 欄
- 大小：1 KB
- 路徑：`bird_data/species_name_map.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| label_id | int64 | 34 | 34 |
| scientific_name | str | 34 | 34 |
| common_name_zh | str | 34 | 34 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| label_id | scientific_name | common_name_zh |
|---|---|---|
| 0 | Acridotheres cristatellus | 八哥 |
| 1 | Aethopyga christinae | 叉尾太陽鳥 |
| 2 | Anarhynchus alexandrinus | 東方環頸鴴 |
| 5 | Ardeola bacchus | 池鷺 |
| 32 | Turdus mandarinus | 中國黑鶇 |


## species_selection.csv

- 格式：CSV（UTF-8 BOM）
- 內容：284 列 × 7 欄
- 大小：13 KB
- 路徑：`bird_data/species_selection.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| scientific_name | str | 284 | 284 |
| common_name | str | 282 | 282 |
| n_observations | int64 | 284 | 85 |
| n_photos | int64 | 284 | 107 |
| n_observers | int64 | 284 | 60 |
| rank | int64 | 284 | 284 |
| kept | bool | 284 | 2 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| scientific_name | common_name | n_observations | n_photos | n_observers | rank | kept |
|---|---|---|---|---|---|---|
| Upupa epops | 戴勝 | 355 | 667 | 153 | 1 | True |
| Acridotheres cristatellus | 八哥 | 298 | 468 | 92 | 2 | True |
| Lanius schach | 棕背伯勞 | 257 | 425 | 104 | 3 | True |
| Prinia inornata | 褐頭鷦鶯 | 21 | 25 | 16 | 93 | False |
| Milvus migrans | 黑鳶 | 129 | 236 | 52 | 16 | True |


## species_summary.csv

- 格式：CSV（UTF-8 BOM）
- 內容：34 列 × 12 欄
- 大小：2 KB
- 路徑：`bird_data/species_summary.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| rank | int64 | 34 | 34 |
| label_id | int64 | 34 | 34 |
| common_name_zh | str | 34 | 34 |
| scientific_name | str | 34 | 34 |
| n_photos | int64 | 34 | 34 |
| n_observations | int64 | 34 | 30 |
| n_observers | int64 | 34 | 27 |
| photos_per_obs | float64 | 34 | 30 |
| n_licensed_photos | int64 | 34 | 33 |
| licensed_ratio | float64 | 34 | 32 |
| first_year | int64 | 34 | 11 |
| last_year | int64 | 34 | 1 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| rank | label_id | common_name_zh | scientific_name | n_photos | n_observations | n_observers | photos_per_obs | n_licensed_photos | licensed_ratio | first_year | last_year |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 33 | 戴勝 | Upupa epops | 658 | 355 | 153 | 1.85 | 431 | 0.655 | 2003 | 2026 |
| 2 | 0 | 八哥 | Acridotheres cristatellus | 465 | 298 | 92 | 1.56 | 299 | 0.643 | 2010 | 2026 |
| 3 | 16 | 棕背伯勞 | Lanius schach | 425 | 257 | 104 | 1.65 | 268 | 0.631 | 2010 | 2026 |
| 6 | 9 | 玉頸鴉 | Corvus torquatus | 395 | 227 | 100 | 1.74 | 240 | 0.608 | 2003 | 2026 |
| 33 | 31 | 小鸊鷉 | Tachybaptus ruficollis | 141 | 83 | 42 | 1.7 | 89 | 0.631 | 2014 | 2026 |


## split_summary_by_species.csv

- 格式：CSV（UTF-8 BOM）
- 內容：34 列 × 9 欄
- 大小：2 KB
- 路徑：`bird_data/split_summary_by_species.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| label_id | int64 | 34 | 34 |
| common_name_zh | str | 34 | 34 |
| train | int64 | 34 | 28 |
| val | int64 | 34 | 22 |
| test | int64 | 34 | 25 |
| total | int64 | 34 | 29 |
| test_ratio | float64 | 34 | 7 |
| val_ratio | float64 | 34 | 9 |
| test_max_group_share | float64 | 34 | 30 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| label_id | common_name_zh | train | val | test | total | test_ratio | val_ratio | test_max_group_share |
|---|---|---|---|---|---|---|---|---|
| 15 | 家燕 | 77 | 16 | 15 | 108 | 0.139 | 0.148 | 0.2 |
| 2 | 東方環頸鴴 | 89 | 18 | 18 | 125 | 0.144 | 0.144 | 0.2222222222222222 |
| 22 | 麻雀 | 89 | 18 | 18 | 125 | 0.144 | 0.144 | 0.2222222222222222 |
| 29 | 珠頸斑鳩 | 109 | 22 | 21 | 152 | 0.138 | 0.145 | 0.1904761904761904 |
| 0 | 八哥 | 315 | 63 | 63 | 441 | 0.143 | 0.143 | 0.1587301587301587 |


## tsne_crop.csv

- 格式：CSV（UTF-8 BOM）
- 內容：7,852 列 × 3 欄
- 大小：238 KB
- 路徑：`bird_data/tsne_crop.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 7852 | 7852 |
| x | float64 | 7852 | 7841 |
| y | float64 | 7852 | 7841 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | x | y |
|---|---|---|
| 14487585.0 | 25.355577 | 76.99606 |
| 14487959.0 | -54.45234 | -43.737415 |
| 14487962.0 | -24.343918 | -74.656845 |
| 480987417.0 | -65.782646 | 15.411285 |
| 727762315.0 | 19.721453 | -7.585606 |


## tsne_full.csv

- 格式：CSV（UTF-8 BOM）
- 內容：7,852 列 × 3 欄
- 大小：239 KB
- 路徑：`bird_data/tsne_full.csv`


欄位：

| 欄位 | 型別 | 非空值數 | 唯一值數 |
|---|---|---|---|
| photo_id | int64 | 7852 | 7852 |
| x | float64 | 7852 | 7841 |
| y | float64 | 7852 | 7841 |


範例列（前 3 列＋隨機列，共 5 列，過長的字串已截斷）：

| photo_id | x | y |
|---|---|---|
| 14487585.0 | 2.8944323 | -22.598003 |
| 14487959.0 | -24.939882 | -70.4108 |
| 14487962.0 | 31.761538 | 66.07858 |
| 480987417.0 | 35.66491 | -48.894093 |
| 727762315.0 | -15.430384 | -26.754505 |


## images/

- 8,310 個檔案，34 個子資料夾


## crops/

- 8,307 個檔案，34 個子資料夾


## report_figs/

- 16 個檔案，0 個子資料夾
