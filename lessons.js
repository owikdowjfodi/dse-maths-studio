window.MATH_STRANDS = [
  ['數與代數', 'Number and Algebra', [
    ['quadratic','一元二次方程','Quadratic equations','Δ'],
    ['functions','函數與圖像','Functions and graphs','ƒ'],
    ['log','指數與對數函數','Exponential and logarithmic functions','log'],
    ['polynomial','多項式','Polynomials','x³'],
    ['equations','進階方程','More about equations','＝'],
    ['variation','變分','Variations','∝'],
    ['sequence','等差與等比數列','Arithmetic and geometric sequences','Σ'],
    ['inequality','不等式與線性規劃','Inequalities and linear programming','≤'],
    ['transform','函數圖像的變換','Transformations of functions','↔'],
  ]],
  ['度量、圖形與空間', 'Measures, Shape and Space', [
    ['line','直線方程','Equations of straight lines','╱'],
    ['circles','圓的基本性質','Basic properties of circles','◯'],
    ['locus','軌跡','Loci','∙'],
    ['circleeq','圓方程','Equations of circles','⊙'],
    ['trig','進階三角','More about trigonometry','∠'],
  ]],
  ['數據處理', 'Data Handling', [
    ['count','排列與組合','Permutations and combinations','n!'],
    ['probability','進階概率','More about probability','P'],
    ['dispersion','離差的度量','Measures of dispersion','σ'],
    ['statistics','統計的應用與誤用','Uses and abuses of statistics','▥'],
  ]],
  ['進階學習單元', 'Further Learning Unit', [
    ['applications','進一步應用','Further applications','⋯'],
    ['inquiry','探究與研習','Inquiry and investigation','?'],
  ]],
  ['初中先備知識', 'Junior secondary foundations', [
    ['percentage','百分率','Percentages','%'],
    ['algebra','代數基礎','Algebra foundations','x'],
    ['geometry','幾何基礎','Geometry foundations','△'],
    ['measurement','度量與精確度','Measurement and accuracy','≈'],
  ]],
];
window.MATH_LESSONS = {
  quadratic: {
    source: 'inequality',
    quick: [
      ['判別式 Discriminant', '$\\Delta=b^2-4ac$', '先把方程寫成 $ax^2+bx+c=0$，並核對 $a\\ne0$。'],
      ['根與交點', '$\\Delta>0,\\quad\\Delta=0,\\quad\\Delta<0$', '實系數二次方程依次有兩個、一個、零個相異實根。拋物線與直線相交的次數同樣可由聯立後的判別式判斷。'],
    ],
    example: ['Drive 工作紙《more about equation》Q16', [
      '將 $y=x^2-2x+1$ 與 $y=4x+c$ 聯立，得 $x^2-6x+1-c=0$。',
      '只有一個交點，所以 $36-4(1-c)=0$，解得 $c=-8$。',
      '代回後為 $(x-3)^2=0$，交點 $(3,4)$ 同時滿足兩條曲線。'
    ]],
    error: '「一個交點」用等號。題目若含參數且二次項系數可能為零，先處理退化成一次方程的情況。',
    check: ['若改為有兩個相異交點，$c$ 的範圍是甚麼？','$36-4(1-c)>0$，所以 $c>-8$。'],
  },
  equations: {
    source: 'equations',
    quick: [
      ['圖解法 Graphical method','$(x,y)$','聯立解對應兩個圖像的共同點。從圖讀到的座標一般是近似值。'],
      ['代入法 Substitution','$y=mx+c$','先用容易整理的方程將一個未知數表示成另一個，再代入。每個合資格的根都要找回相應的另一個未知數。'],
    ],
    example:['Drive 第 1 章工作紙 §1.1，圖像交點', [
      '把等式各自視為一條圖像，找出同時在兩條曲線上的點。',
      '逐一讀取每個交點的橫座標與縱座標，寫成有序對。',
      '若題目要精確解，回到代數式聯立，將每組值代回原聯立方程。'
    ]],
    error:'有兩個交點時需要兩組有序對。由代入或平方得到的根，仍要核對原式的限制。',
    check:['兩個圖像在實數範圍內無交點，聯立方程有多少組實解？','零組。實解必須同時滿足兩條圖像的方程。'],
  },
  variation: {
    source:'variation',
    quick:[
      ['正變與反變 Direct and inverse variation', '$y=kx^n\\quad\\text{or}\\quad y=k/x^n$', '反變的分母不可為零。由已知一組數值求變分常數，再用同一常數。'],
      ['聯變與部分變 Joint and partial variation', '$z=kxy^2,\\qquad y=a+bx$', '聯變用乘積表示。部分變要把各部分相加，常數部分要獨立保留。'],
    ],
    example:['Drive 第 4 章工作紙第 2 頁，正變', [
      '$p$ 與 $q^2$ 成正變，所以 $p=kq^2$。',
      '由 $q=2$ 時 $p=28$，得 $28=4k$，因此 $k=7$。',
      '所求關係為 $p=7q^2$。代回 $q=2$ 得 $p=28$。'
    ]],
    error:'見到「與平方成正變」要先平方自變量。見到「部分為常數」時，常數要加在變分項外。',
    check:['如果 $q$ 加倍，$p$ 變為原來多少倍？','四倍，因為 $p$ 與 $q^2$ 成正變。'],
  },
  inequality: {
    source:'inequality',
    quick:[
      ['一元一次不等式 Linear inequality','$-ax>b\\ \\Rightarrow\\ x<-b/a\\quad(a>0)$','除以負數時反轉不等號。若同時要滿足兩條不等式，取兩個解集的交集。'],
      ['二次不等式 Quadratic inequality','$y=ax^2+bx+c$','由首項決定開口方向，由根找分界。先判斷哪段圖像在橫軸上方，再決定端點是否包括。'],
    ],
    example:['Drive 第 2 章工作紙第 2 頁，線性不等式', [
      '$5(x+4)>x$ 展開為 $5x+20>x$。',
      '移項後 $4x>-20$，所以 $x>-5$。',
      '數線在 $-5$ 畫空心圓，解集沿右方伸展。'
    ]],
    error:'乘除同一負數後要反轉方向。嚴格不等式不包含端點。',
    check:['解 $-2x\\ge 6$。','$x\\le -3$。因為除以 $-2$，方向反轉。'],
  },
  transform: {
    source:'transform',
    quick:[
      ['平移 Translation','$g(x)=f(x-h)+k$','圖像向右移 $h$ 和向上移 $k$。若其中一值為負，方向相反。'],
      ['反射與縮放 Reflection and scaling','$-f(x),\\qquad f(-x),\\qquad f(ax)$','前兩項分別以 $x$ 軸和 $y$ 軸反射。$a\\ne0$ 時，$f(ax)$ 的橫向比例為 $1/|a|$，$a<0$ 時同時以 $y$ 軸反射。'],
    ],
    example:['Drive《Transformation of Graphs MCQ》Q1', [
      '取 $f$ 的原圖上一點 $(u,v)$，即 $f(u)=v$。',
      '在 $g(x)=f(x+4)-3$ 中取 $x=u-4$，便有 $g(x)=v-3$。',
      '追蹤頂點或其他特徵點，將原圖向左移 4、向下移 3。'
    ]],
    error:'括號內的平移要令輸入回到原來的值。例如 $x+4=u$，所以新橫座標是 $u-4$。',
    check:['若 $(3,5)$ 在原圖上，$(3,5)$ 在 $-f(x-2)$ 的像是哪一點？','$(5,-5)$。先向右平移 2，再以 $x$ 軸反射。'],
  },
  polynomial: {
    source:'Polynomials.pdf',
    quick:[
      ['多項式除法 Division algorithm','$f(x)=d(x)q(x)+r(x)$','餘式為零或其階數小於除式的階數。'],
      ['餘式定理 Remainder theorem','$f(a)=r$','除以 $x-a$ 的餘數是 $f(a)$。若 $f(a)=0$，則 $x-a$ 是因式。'],
    ],
    example:['Drive《Polynomials》Q1(a)',[
      '將工作紙給出的除式、商式及餘式組合為 $f(x)=(x^2-2x+3)(2x^2-x-k)-6x+2k+4$。',
      '除以 $x+1$ 的餘數為 $f(-1)$，因此 $6(3-k)+10+2k=-28$。',
      '化簡得 $28-4k=-28$，即 $k=14$。代入校驗，餘數確為 $-28$。'
    ]],
    error:'除以 $x+1$ 應代入 $-1$。除以二次式時，餘式可以是一次式。',
    check:['除以 $2x-5$，應用餘式定理要代入哪個值？','$x=\\frac52$，因為此值令除式為零。'],
  },
  percentage: {
    source:'Junior Topic - Percentage.pdf',
    quick:[
      ['折扣與加價','$S=M(1-d),\\qquad M=C(1+r)$','用小數表示率。折扣以標價 $M$ 為基準，加價率 $r$ 以成本 $C$ 為基準。'],
      ['盈利百分率','$\\dfrac{S-C}{C}\\times100\\%$','百分率的分母是成本。若差額為負，可把其絕對值表達為虧損。'],
    ],
    example:['Drive《Junior Topic – Percentage》Q1',[
      '成本 160 元，標價為 $160(1+0.75)=280$ 元。',
      '折扣 35% 後，售價為 $280(1-0.35)=182$ 元。',
      '盈利為 22 元，所以盈利百分率為 $22/160\\times100\\%=13.75\\%$。'
    ]],
    error:'連續百分率要按先後次序乘變化因子，因為兩次變化可能以不同金額為基準。',
    check:['原價先加 20%，再減 20%，最後剩下原價的百分之幾？','$1.2\\times0.8=0.96$，所以剩下 96%。'],
  },
};
