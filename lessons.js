window.MATH_STRANDS = [
  [
    "Number and Algebra",
    "Number and Algebra",
    [
      [
        "quadratic",
        "Quadratic equations",
        "Quadratic equations",
        "Δ"
      ],
      [
        "functions",
        "Functions and graphs",
        "Functions and graphs",
        "ƒ"
      ],
      [
        "log",
        "Exponential and logarithmic functions",
        "Exponential and logarithmic functions",
        "log"
      ],
      [
        "polynomial",
        "Polynomials",
        "Polynomials",
        "x³"
      ],
      [
        "equations",
        "More about equations",
        "More about equations",
        "＝"
      ],
      [
        "variation",
        "Variations",
        "Variations",
        "∝"
      ],
      [
        "sequence",
        "Arithmetic and geometric sequences",
        "Arithmetic and geometric sequences",
        "Σ"
      ],
      [
        "inequality",
        "Inequalities and linear programming",
        "Inequalities and linear programming",
        "≤"
      ],
      [
        "transform",
        "Transformations of functions",
        "Transformations of functions",
        "↔"
      ]
    ]
  ],
  [
    "Measures, Shape and Space",
    "Measures, Shape and Space",
    [
      [
        "line",
        "Equations of straight lines",
        "Equations of straight lines",
        "╱"
      ],
      [
        "circles",
        "Basic properties of circles",
        "Basic properties of circles",
        "◯"
      ],
      [
        "locus",
        "Loci",
        "Loci",
        "∙"
      ],
      [
        "circleeq",
        "Equations of circles",
        "Equations of circles",
        "⊙"
      ],
      [
        "trig",
        "More about trigonometry",
        "More about trigonometry",
        "∠"
      ]
    ]
  ],
  [
    "Data Handling",
    "Data Handling",
    [
      [
        "count",
        "Permutations and combinations",
        "Permutations and combinations",
        "n!"
      ],
      [
        "probability",
        "More about probability",
        "More about probability",
        "P"
      ],
      [
        "dispersion",
        "Measures of dispersion",
        "Measures of dispersion",
        "σ"
      ],
      [
        "statistics",
        "Uses and abuses of statistics",
        "Uses and abuses of statistics",
        "▥"
      ]
    ]
  ],
  [
    "Further Learning Unit",
    "Further Learning Unit",
    [
      [
        "applications",
        "Further applications",
        "Further applications",
        "⋯"
      ],
      [
        "inquiry",
        "Inquiry and investigation",
        "Inquiry and investigation",
        "?"
      ]
    ]
  ],
  [
    "Junior secondary foundations",
    "Junior secondary foundations",
    [
      [
        "percentage",
        "Percentages",
        "Percentages",
        "%"
      ],
      [
        "algebra",
        "Algebra foundations",
        "Algebra foundations",
        "x"
      ],
      [
        "geometry",
        "Geometry foundations",
        "Geometry foundations",
        "△"
      ],
      [
        "measurement",
        "Measurement and accuracy",
        "Measurement and accuracy",
        "≈"
      ]
    ]
  ]
];
window.MATH_LESSONS = {
  "quadratic": {
    "source": "inequality",
    "quick": [
      [
        "Discriminant",
        "$\\Delta=b^2-4ac$",
        "Write the equation in the form $ax^2+bx+c=0$ and check that $a\\ne0$."
      ],
      [
        "Roots and intersections",
        "$\\Delta>0,\\quad\\Delta=0,\\quad\\Delta<0$",
        "A quadratic with real coefficients has two, one, or no distinct real roots, respectively. To count the intersections of a parabola and a line, equate their expressions for $y$ and use the discriminant of the resulting equation."
      ]
    ],
    "example": [
      "More about Equations worksheet, Q16",
      [
        "Equate $y=x^2-2x+1$ and $y=4x+c$ to obtain $x^2-6x+1-c=0$.",
        "There is exactly one point of intersection, so $36-4(1-c)=0$, giving $c=-8$.",
        "Substituting back gives $(x-3)^2=0$. The point $(3,4)$ lies on both graphs."
      ]
    ],
    "error": "For exactly one intersection, set the discriminant equal to zero. If a parameter could make the quadratic coefficient zero, handle the resulting linear equation separately.",
    "check": [
      "What range of $c$ gives two distinct points of intersection?",
      "$36-4(1-c)>0$, so $c>-8$."
    ]
  },
  "equations": {
    "source": "equations",
    "quick": [
      [
        "Graphical method",
        "$(x,y)$",
        "The solutions are the points where the graphs intersect. Coordinates read from a graph are usually approximate."
      ],
      [
        "Substitution",
        "$y=mx+c$",
        "Rearrange the simpler equation to express one unknown in terms of the other, then substitute. Find the corresponding value of the other unknown for each valid root."
      ]
    ],
    "example": [
      "Chapter 1 worksheet, §1.1: intersections of graphs",
      [
        "Plot each equation and find the points they have in common.",
        "Read the horizontal and vertical coordinates of each intersection and write them as ordered pairs.",
        "For exact values, solve the simultaneous equations algebraically and substitute each pair into both original equations."
      ]
    ],
    "error": "Two intersections give two ordered pairs. Check that any roots obtained by substitution or squaring satisfy the original equations and restrictions.",
    "check": [
      "How many real solutions are there if the two graphs do not intersect?",
      "None. A real solution must satisfy both equations."
    ]
  },
  "variation": {
    "source": "variation",
    "quick": [
      [
        "Direct and inverse variation",
        "$y=kx^n\\quad\\text{or}\\quad y=k/x^n$",
        "In inverse variation, the denominator cannot be zero. Find the constant of variation from a known pair of values and use that same constant throughout."
      ],
      [
        "Joint and partial variation",
        "$z=kxy^2,\\qquad y=a+bx$",
        "Use a product for joint variation. In partial variation, add the separate components, including any constant term."
      ]
    ],
    "example": [
      "Chapter 4 worksheet, p. 2: direct variation",
      [
        "$p$ varies directly as $q^2$, so $p=kq^2$.",
        "When $q=2$, $p=28$, giving $28=4k$ and hence $k=7$.",
        "The relationship is $p=7q^2$. Substituting $q=2$ gives $p=28$ as expected."
      ]
    ],
    "error": "If a quantity varies as the square of another, square the input. If part of the quantity is constant, add that constant separately.",
    "check": [
      "If $q$ doubles, by what factor does $p$ change?",
      "It quadruples because $p$ varies directly as $q^2$."
    ]
  },
  "inequality": {
    "source": "inequality",
    "quick": [
      [
        "Linear inequality in one unknown",
        "$-ax>b\\ \\Rightarrow\\ x<-b/a\\quad(a>0)$",
        "Reverse the inequality sign when dividing by a negative number. To satisfy two inequalities at once, take the intersection of their solution sets."
      ],
      [
        "Quadratic inequality",
        "$y=ax^2+bx+c$",
        "The leading coefficient determines the direction in which the parabola opens. Use the roots to split the number line into intervals. Check the sign on each interval and decide whether to include the endpoints."
      ]
    ],
    "example": [
      "Chapter 2 worksheet, p. 2: linear inequalities",
      [
        "Expand $5(x+4)>x$ to obtain $5x+20>x$.",
        "Rearrange to get $4x>-20$, so $x>-5$.",
        "Draw an open circle at $-5$ and shade to the right on the number line."
      ]
    ],
    "error": "Reverse the inequality when multiplying or dividing by a negative number. A strict inequality excludes the endpoints.",
    "check": [
      "Solve $-2x\\ge 6$.",
      "$x\\le -3$. Dividing by $-2$ reverses the inequality."
    ]
  },
  "transform": {
    "source": "transform",
    "quick": [
      [
        "Translation",
        "$g(x)=f(x-h)+k$",
        "The graph shifts $h$ units right and $k$ units up. A negative value means a shift in the opposite direction."
      ],
      [
        "Reflection and scaling",
        "$-f(x),\\qquad f(-x),\\qquad f(ax)$",
        "The first two expressions reflect the graph in the $x$-axis and $y$-axis, respectively. For $a\\ne0$, the horizontal scale factor of $f(ax)$ is $1/|a|$. If $a<0$, also reflect the graph in the $y$-axis."
      ]
    ],
    "example": [
      "Transformation of Graphs MCQ, Q1",
      [
        "Choose a point $(u,v)$ on the original graph of $f$, so $f(u)=v$.",
        "In $g(x)=f(x+4)-3$, let $x=u-4$. Then $g(x)=v-3$.",
        "Track the vertex or another key point. The graph shifts four units left and three units down."
      ]
    ],
    "error": "Set the expression inside the brackets equal to the original input. If $x+4=u$, the new horizontal coordinate is $u-4$.",
    "check": [
      "If $(3,5)$ lies on the original graph, where does it move on the graph of $-f(x-2)$?",
      "$(5,-5)$. Shift two units to the right, then reflect in the $x$-axis."
    ]
  },
  "polynomial": {
    "source": "Polynomials.pdf",
    "quick": [
      [
        "Division algorithm",
        "$f(x)=d(x)q(x)+r(x)$",
        "The remainder is zero or has a lower degree than the divisor."
      ],
      [
        "Remainder theorem",
        "$f(a)=r$",
        "The remainder when dividing by $x-a$ is $f(a)$. If $f(a)=0$, then $x-a$ is a factor."
      ]
    ],
    "example": [
      "Polynomials worksheet, Q1(a)",
      [
        "Combine the given divisor, quotient, and remainder to obtain $f(x)=(x^2-2x+3)(2x^2-x-k)-6x+2k+4$.",
        "The remainder when dividing by $x+1$ is $f(-1)$, so $6(3-k)+10+2k=-28$.",
        "Simplify to $28-4k=-28$, giving $k=14$. Substitution gives the required remainder of $-28$."
      ]
    ],
    "error": "Substitute $-1$ when the divisor is $x+1$. A linear remainder is possible when the divisor is quadratic.",
    "check": [
      "What value should you substitute when dividing by $2x-5$?",
      "$x=\\frac52$, because this makes the divisor zero."
    ]
  },
  "percentage": {
    "source": "Junior Topic - Percentage.pdf",
    "quick": [
      [
        "Discount and markup",
        "$S=M(1-d),\\qquad M=C(1+r)$",
        "Write the rates as decimals. Calculate the discount on the marked price $M$ and the markup rate $r$ on the cost price $C$."
      ],
      [
        "Percentage profit",
        "$\\dfrac{S-C}{C}\\times100\\%$",
        "Divide the profit by the cost price. A negative result is a loss. Its absolute value gives the percentage loss."
      ]
    ],
    "example": [
      "Junior Topic – Percentage, Q1",
      [
        "The cost is HKD 160, so the marked price is $160(1+0.75)=280$ dollars.",
        "After a 35% discount, the selling price is $280(1-0.35)=182$ dollars.",
        "The profit is HKD 22, giving $22/160\\times100\\%=13.75\\%$."
      ]
    ],
    "error": "Multiply the percentage change factors in order. Each change can use a different starting amount.",
    "check": [
      "A price rises by 20%, then falls by 20%. What percentage of the original price remains?",
      "$1.2\\times0.8=0.96$, so 96% remains."
    ]
  }
};
